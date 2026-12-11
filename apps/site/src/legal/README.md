# Legal slots

Only text supplied and approved by the specialist goes here (doc 21 §8), one file per page and
language: `privacy.ro.html`, `privacy.en.html`, `terms.ro.html`, `terms.en.html`. Each file is an
HTML fragment (headings from `<h2>`, paragraphs, lists, links); no scripts, no styles, no images
from other origins. The site test refuses any `<script>`.

Until a file exists, its page says the text is being prepared, and `docs/launch-checklist.md`
marks the slot as blocking. Changing a published text also changes the legal version in
`bootstrap`, so the app asks adults to accept it again (doc 21 §4).
