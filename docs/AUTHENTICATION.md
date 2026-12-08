# Authentication and authorization

The loopback Atlas route verifies its independent server-side development token and exact origin before accessing data. This grants the developer owner-level access to a named development database. The demo profile picker and stored business users never authenticate the Atlas API. The Vercel entry denies all requests before opening a database connection.

Before hosted use, integrate an approved identity provider and verify every session on the server. Map identity subjects to server-managed roles and approved shop access. Owners, managers and cashiers then need separate read and write permissions, including filtered responses, administrator-only backup, stock and payroll restrictions, durable rate limits, and verified audit identity. Use that same session boundary for hosted Cloudinary writes.
