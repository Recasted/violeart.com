# Managing your website

Everything is done on **github.com/Recasted/violeart.com**. After every change, the site updates itself within about a minute.

## Adding your own paintings and drawings
1. In the repository, open the folder `art`, then `paintings` (or `drawings`).
2. Click **Add file → Upload files** and drag in your photos (JPG or PNG).
3. Click **Commit changes**.

**The file name becomes the caption.** Separate the parts with " - ":

    Lavender Dusk - Oil on canvas - 80 x 60 cm - 2026.jpg

Only the title is required. A number at the start (`01 `, `02 `) sets the order and is not shown.
As soon as your first work is uploaded, the example paintings disappear automatically.

## Removing a work
Open the photo in `art/paintings` or `art/drawings`, click **⋯** (top right) → **Delete file**, then **Commit changes**.

## Changing your text (About, email, Instagram)
1. Open `site-info.txt` and click the **pencil ✏️** (Edit).
2. Change the text. Leave an empty line between paragraphs of the About text.
3. Click **Commit changes**.

## Connecting violeart.com (one time only)
At Namecheap → Domain List → Manage → **Advanced DNS**, add:

| Type  | Host | Value               |
|-------|------|---------------------|
| A     | @    | 185.199.108.153     |
| A     | @    | 185.199.109.153     |
| A     | @    | 185.199.110.153     |
| A     | @    | 185.199.111.153     |
| CNAME | www  | recasted.github.io. |

Delete any old "parking" records for `@` or `www`. Leave the email records (MX and TXT) as they are.
Then on GitHub: **Settings → Pages → Custom domain** → `violeart.com` → Save, and later tick **Enforce HTTPS**.
