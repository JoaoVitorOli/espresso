use std::sync::Mutex;

#[derive(Debug, Clone, PartialEq)]
pub struct SupabaseSession {
    pub access_token: String,
    pub user_id: String,
}

pub struct SyncState(pub Mutex<Option<SupabaseSession>>);

impl SyncState {
    pub fn new() -> Self {
        Self(Mutex::new(None))
    }
}
