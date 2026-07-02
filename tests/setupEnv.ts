// Shared test secrets so token/hash functions work without a real .env file.
process.env.ROOM_TOKEN_SECRET ??= "test-room-token-secret";
process.env.OWNER_TOKEN_SECRET ??= "test-owner-token-secret";
process.env.CONTRIBUTOR_TOKEN_SECRET ??= "test-contributor-token-secret";
process.env.RATE_LIMIT_SECRET ??= "test-rate-limit-secret";
