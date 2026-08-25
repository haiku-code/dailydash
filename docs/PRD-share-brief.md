# PRD · Share today's brief

DailyDash shows your morning news on one page. There is no way to pass it on
except copying headlines out by hand, so people send screenshots nobody can click.

**Goal:** get the whole brief out of DailyDash in one action — readable and
clickable wherever it lands.

## 1 · The brief as Markdown

- Every article the page is showing: headline, working link, source, summary.
- Grouped by source.
- Dated, so a copy kept for later says which morning it is.
- A morning with no articles still produces something honest, not an empty file.

What a two-article morning looks like:

```markdown
# DailyDash — 22 August 2026

## Geektime

- [שלוש הודעות שפתחו את כנס המפתחים](https://www.geektime.co.il/example-1)
  משפט אחד שמסכם על מה הכתבה.

## Ynet Tech

- [הסטארטאפ הישראלי שגייס 40 מיליון דולר](https://www.ynet.co.il/example-2)
  משפט אחד שמסכם על מה הכתבה.
```

A morning with nothing in it keeps the heading and says so on one line.

## 2 · Copy it

- One control in the page header, next to Refresh.
- One click puts it on the clipboard, with visible confirmation.
- If the browser refuses, say so — don't leave the user believing it worked.

## 3 · Save it

- The same content, downloadable as a file named for the day.

## Out of scope

Posting to Slack or email · choosing which articles to include · any format
other than Markdown · changing how articles are collected, ranked or shown.

## Success

One click, one paste, every link works.
