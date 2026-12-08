# Offline image sync

Image previews and local saves use IndexedDB. Hosted demo uploads stay **Local only**. In the protected development session, saved images are **Pending upload**. The Cloud image sync panel processes pending images one at a time while connected and online. A saved product image can be queued from Products and processed when the administrator returns to Settings. Existing local images enter the queue when the administrator selects **Sync image**.

**Uploading** shows progress for transfer to the local server. **Synced** records the Cloudinary URL and public ID. A failed provider request becomes **Upload failed** and shows **Retry upload**. A disconnected upload remains pending. Connect again after reloading and open Settings to resume. The server uses identical public IDs for identical image bytes within the same purpose, with overwrites disabled.

Images are displayed from IndexedDB first and may use their validated Cloudinary URL when the local blob is missing. Cloud sync concerns image files only. Shop records, accounts and sales remain local to the browser.

## Atlas records

The Atlas workspace leaves its last loaded view visible while offline and pauses edits and checkout. It does not queue offline financial changes. Pending checkout confirmation can be checked from the POS. Revision conflicts require refreshing the Atlas records before resubmission.

A failed record save after upload retains the Cloudinary receipt for a retry after records are reloaded and cloud sync reconnects. The retry can link the delivery URL without transferring the image again.

## Firebase sessions

The Firebase identity may persist locally across browser restarts. The workspace requires online Firebase token verification and Atlas access on entry or reconnect. The app clears its in-memory workspace when the browser goes offline and does not queue checkout or other financial changes. Pending checkout keys support confirmation for the same verified UID after reconnecting. Local IndexedDB image staging still applies. Secure offline billing and synchronization remain unimplemented.
