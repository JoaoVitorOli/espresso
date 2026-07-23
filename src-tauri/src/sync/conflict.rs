use chrono::{DateTime, Utc};

#[derive(Debug, Clone, Copy)]
pub struct LocalPageSync {
    pub updated_at: DateTime<Utc>,
    pub dirty: bool,
    pub last_synced_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Copy)]
pub struct RemotePageSync {
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SyncDecision {
    Push,
    Pull,
    Conflict,
    Delete,
    NoOp,
}

pub fn resolve_conflict(local: &LocalPageSync, remote: Option<&RemotePageSync>) -> SyncDecision {
    let Some(remote) = remote else {
        return if local.dirty {
            SyncDecision::Push
        } else {
            SyncDecision::Delete
        };
    };

    if !local.dirty {
        return if remote.updated_at > local.updated_at {
            SyncDecision::Pull
        } else {
            SyncDecision::NoOp
        };
    }

    match local.last_synced_at {
        None => SyncDecision::Conflict,
        Some(last_synced_at) => {
            if remote.updated_at > last_synced_at {
                SyncDecision::Conflict
            } else {
                SyncDecision::Push
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn at(seconds_from_epoch: i64) -> DateTime<Utc> {
        DateTime::from_timestamp(seconds_from_epoch, 0).unwrap()
    }

    #[test]
    fn pushes_new_local_page_never_seen_remotely() {
        let local = LocalPageSync {
            updated_at: at(100),
            dirty: true,
            last_synced_at: None,
        };

        assert_eq!(resolve_conflict(&local, None), SyncDecision::Push);
    }

    #[test]
    fn deletes_locally_when_clean_page_is_absent_remotely() {
        let local = LocalPageSync {
            updated_at: at(100),
            dirty: false,
            last_synced_at: Some(at(100)),
        };

        assert_eq!(resolve_conflict(&local, None), SyncDecision::Delete);
    }

    #[test]
    fn pulls_when_local_is_clean_and_remote_is_newer() {
        let local = LocalPageSync {
            updated_at: at(100),
            dirty: false,
            last_synced_at: Some(at(100)),
        };
        let remote = RemotePageSync { updated_at: at(200) };

        assert_eq!(resolve_conflict(&local, Some(&remote)), SyncDecision::Pull);
    }

    #[test]
    fn does_nothing_when_local_is_clean_and_remote_is_not_newer() {
        let local = LocalPageSync {
            updated_at: at(100),
            dirty: false,
            last_synced_at: Some(at(100)),
        };
        let remote = RemotePageSync { updated_at: at(100) };

        assert_eq!(resolve_conflict(&local, Some(&remote)), SyncDecision::NoOp);
    }

    #[test]
    fn pushes_when_local_is_dirty_and_remote_has_not_changed_since_last_sync() {
        let local = LocalPageSync {
            updated_at: at(300),
            dirty: true,
            last_synced_at: Some(at(100)),
        };
        let remote = RemotePageSync { updated_at: at(100) };

        assert_eq!(resolve_conflict(&local, Some(&remote)), SyncDecision::Push);
    }

    #[test]
    fn pushes_when_remote_timestamp_exactly_matches_last_synced_at() {
        let local = LocalPageSync {
            updated_at: at(300),
            dirty: true,
            last_synced_at: Some(at(100)),
        };
        let remote = RemotePageSync { updated_at: at(100) };

        assert_eq!(resolve_conflict(&local, Some(&remote)), SyncDecision::Push);
    }

    #[test]
    fn flags_conflict_when_both_local_and_remote_changed_since_last_sync() {
        let local = LocalPageSync {
            updated_at: at(300),
            dirty: true,
            last_synced_at: Some(at(100)),
        };
        let remote = RemotePageSync { updated_at: at(200) };

        assert_eq!(resolve_conflict(&local, Some(&remote)), SyncDecision::Conflict);
    }

    #[test]
    fn flags_conflict_when_local_is_dirty_but_was_never_synced_and_remote_already_exists() {
        let local = LocalPageSync {
            updated_at: at(100),
            dirty: true,
            last_synced_at: None,
        };
        let remote = RemotePageSync { updated_at: at(50) };

        assert_eq!(resolve_conflict(&local, Some(&remote)), SyncDecision::Conflict);
    }

    #[test]
    fn does_not_lose_data_by_ever_silently_overwriting_a_diverged_remote() {
        let local = LocalPageSync {
            updated_at: at(500),
            dirty: true,
            last_synced_at: Some(at(400)),
        };
        let remote = RemotePageSync { updated_at: at(401) };

        assert_eq!(resolve_conflict(&local, Some(&remote)), SyncDecision::Conflict);
    }
}
