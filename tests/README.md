# Tests

`offline_e2e.py` runs the built app in a real browser against a fake Google
Sheet, cuts the "signal", and checks that nothing logged without signal is lost:

- logs wait on the phone, in order, and are sent when signal returns
- the app opens and keeps working with no signal
- an older copy on the sheet never overwrites unsent work on the phone

Run:

    npm run build && npx vite preview --port 4173 &
    python3 tests/offline_e2e.py

Needs Python Playwright and Google Chrome at /usr/bin/google-chrome.
