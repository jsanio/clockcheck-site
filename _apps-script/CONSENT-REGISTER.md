# Consent register: Android sign-up list

Keep this file. Each row says what a person saw next to the "Notify me" button when their sign-up was recorded, so you can show what they agreed to. **Text under a label never changes once someone has signed up under it.** Change any word of the sentence (even a typo) and you must make a new label (`-v2`, `-v3`...), change `data-consent` in `_src/home.html`, and add the new label to `ALLOWED_CONSENT_VERSIONS` in `android-list.gs` (keep the old one allowed for a few days: a browser with the old page cached still sends it). Never widen the use for old sign-ups.

| Label | First live | Exact text | Policy section "Last updated" |
| --- | --- | --- | --- |
| `2026-11-29-v1` | [date the box goes live] | "By tapping Notify me, you agree that ClockCheck may use your email address to send you one email when the Android version is ready. We use it for nothing else, and you can ask us to delete it at any time. Privacy policy" | [date the policy goes live] (drafted as November 30, 2026) |
| `email-request` | same | "Person emailed hello@clockcheck.app asking to be notified when the Android version is ready" | n/a: add by hand as a row, with the date and this label |

Promises these rows rest on (the policy section "Android sign-up list"): one email, sent by hand, when Android is available; the whole list deleted within **14 days** after that email; each address deleted **12 months** after it was added if Android has not launched by then (`daily-cleanup.gs` does this automatically, every day around 3am; switched on 2026-11-30, trigger visible under Triggers in the Apps Script editor); requests to see, fix or delete answered within **7 days**. Approved by Jason on 2026-11-30.

Delete people who emailed to be added (and their messages) together with the list. At the end, delete the whole Google Sheet file and empty the Drive trash, undeploy the web app, delete the Apps Script project, and delete the Sent copy of the launch email.
