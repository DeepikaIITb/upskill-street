# Before you share the link: things only you can do

## Must do

- [ ] **Set the real launch date.** In `content/course.json`, `"launch_date"` is `"2026-11-21"`, a preview date so you could test. Change it to the day Day 1 should open (7 am IST), in `YYYY-MM-DD` form.
- [ ] **Write Day 13.** Its two cards say `TODO: update before Day 13`. Replace them with one or two recent AI changes your neighbours will notice, each with a source you've checked. Update close to the date.
- [ ] **Re-record Fizz's voice after editing cards** (README, "Fizz's voice"). Day 13 has no audio until its TODO cards are replaced and re-recorded.
- [ ] **Re-record Fizz's voice for the new "Under the hood" slides.** Every day now has a tech slide after its cards. They play silently (on a reading timer) until you run `python scripts/make-voice.py`, which records only the new slides.
- [ ] **Review the new tech words and daily missions** (`"tech"` and `"target"` in each day of `content/course.json`). They're drafts in the same plain style; edit freely.
- [ ] **Review Days 8 to 14.** These are drafts for you to approve: tone, examples, and whether the answers feel fair.
- [ ] **Set up Supabase and Vercel** (README, Steps 1 to 3), including the three environment variables.
- [ ] **Pick an admin passcode** that isn't guessable, and share it only with the committee.
- [ ] **Do Day 1 yourself on a real phone** after deploying, then open `/admin` and check you're counted.

## Check the facts

No statistics are used anywhere in the content. These are the factual claims. Please confirm each one reads right to you:

- [ ] **Day 2:** leap years. Century years are leap years only if divisible by 400 (1900 no, 2000 yes); 2024 was a leap year.
- [ ] **Day 5:** water boils at about 100°C at sea level and at a lower temperature at altitude, so food takes longer to cook.
- [ ] **Day 12:** "Some tools may keep chats, so check the settings in the one you use." This is kept general on purpose. If you name a specific tool, check its current policy first.
- [ ] **Day 12:** the advice to check your company's AI policy before pasting work documents.

- [ ] **Tech words (rules of thumb, not statistics):** Day 5 says models learn up to a cutoff date and only know newer things if the app searches the web. Day 9 says the same prompt gives different drafts because of built-in randomness ("temperature"). Day 10 says many apps have a "think" or "reasoning" option. Day 12 says some apps may use chats to train models unless switched off. Day 13 says most AI apps can read photos, voice and PDFs.
- [ ] **Day 1 tech slide** shows made-up "likely / maybe / no" bars for "The chai is too ___". They illustrate the idea; they are not real numbers.

## Optional

- [ ] **Videos.** Any day can have a short video: paste a YouTube (unlisted) or MP4 link into that day's `"video_url"`. Empty means cards are shown.
- [ ] **Badge wording.** Day 7 and Day 14 badge lines are in `src/lib/course.ts` (`BADGES`).
- [ ] **WhatsApp announcement.** A short message with the link, the launch date and "3 minutes a day, starts 7 am".
- [ ] **Push reminders** were left out, as you asked. People can add the app to their home screen instead.
