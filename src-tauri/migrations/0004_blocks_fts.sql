CREATE VIRTUAL TABLE blocks_fts USING fts5(
  page_id UNINDEXED,
  text
);
