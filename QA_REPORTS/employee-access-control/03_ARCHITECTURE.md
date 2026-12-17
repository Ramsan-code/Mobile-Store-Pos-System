# Architecture

Firebase provides the verified UID. MongoDB provides the shop, account status, role, individual grants and assignment version. The Owner edits a local draft and submits a versioned grant list. The server commits the grant update with its audit event. Templates are stored separately from assignments. The application reloads the profile on focus, initialization and a visible-session interval. Its active workspace remounts when effective access changes.
