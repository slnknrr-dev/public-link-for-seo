# slnknrr links

Short links to the projects of Yury Slinkin. Type `slnknrr-dev.github.io/public-link/` and a name from the list, and you are there: `slnknrr-dev.github.io/public-link/webcryptoapi-impl.js`, `…/webcryptoapi-impl.js/tools`. Case and small typos do not matter. A path after `#/` goes to the same path under the target: `…/personal-site#/tools/fastedit`, also with an anchor: `…#/tools/fastedit#download`.

The accounts and sites of the same person, and where each of them links back: [proofs](https://slnknrr-dev.github.io/public-link/proofs/). The links on GitHub are searches across all the repositories, so they include whatever is added later; the searches of files need a GitHub sign-in.

<!--
Format, checked by build.mjs on every push (an error names the line):
  - [name](target) - text          a short link: /public-link/name → target
  - [name](target) ([alias](target) [alias](target)) - text
                                   the same with more names: /public-link/alias → its target
  [word](target) inside the text   a nested short link /public-link/name/word, when word is one name-like word;
                                   every alias gets it too: /public-link/alias/word
A fragment of a short link: #anchor stays a fragment of the target; #/path and #/path#anchor become a path
(and an anchor) under the target.
Names: a-z, 0-9, ".", "_", "-", starting with a letter or a digit; each one once. "proofs" is taken by proofs/README.md.
-->

## Me

- [personal-site](https://slnknrr.xyz/) ([website](https://slnknrr.xyz/) [site](https://slnknrr.xyz/) [homepage](https://slnknrr.xyz/) [slnknrr.xyz](https://slnknrr.xyz/)) - the personal site of Yury Slinkin; a path after `#/` opens that page of the site

## On GitHub

- [cv-on-github](https://github.com/search?q=user%3Aslnknrr-dev+path%3A**%2F*_CV.md&type=code) ([resume-on-github](https://github.com/search?q=user%3Aslnknrr-dev+path%3A**%2F*_CV.md&type=code) [cv](https://github.com/search?q=user%3Aslnknrr-dev+path%3A**%2F*_CV.md&type=code) [resume](https://github.com/search?q=user%3Aslnknrr-dev+path%3A**%2F*_CV.md&type=code)) - what each repository shows about its author, one `*_CV.md` per language; in [javascript](https://github.com/search?q=user%3Aslnknrr-dev+path%3A**%2FJAVASCRIPT_CV.md&type=code)
- [lessons-on-github](https://github.com/search?q=user%3Aslnknrr-dev+path%3A**%2F*_LESSON.md+NOT+path%3A*%2F*_KA_LESSON.md+NOT+path%3A*%2F*_RU_LESSON.md&type=code) ([tutorials-on-github](https://github.com/search?q=user%3Aslnknrr-dev+path%3A**%2F*_LESSON.md+NOT+path%3A*%2F*_KA_LESSON.md+NOT+path%3A*%2F*_RU_LESSON.md&type=code) [lessons](https://github.com/search?q=user%3Aslnknrr-dev+path%3A**%2F*_LESSON.md+NOT+path%3A*%2F*_KA_LESSON.md+NOT+path%3A*%2F*_RU_LESSON.md&type=code)) - lesson series that rebuild a repository file by file, without the translations; in [javascript](https://github.com/search?q=user%3Aslnknrr-dev+path%3A**%2F*_JAVASCRIPT_LESSON.md+NOT+path%3A*%2F*_JAVASCRIPT_KA_LESSON.md+NOT+path%3A*%2F*_JAVASCRIPT_RU_LESSON.md&type=code)
- [rnd-on-github](https://github.com/search?q=user%3Aslnknrr-dev+path%3A**%2F*_RND.md+NOT+path%3A*%2F*_KA_RND.md+NOT+path%3A*%2F*_RU_RND.md&type=code) ([research-on-github](https://github.com/search?q=user%3Aslnknrr-dev+path%3A**%2F*_RND.md+NOT+path%3A*%2F*_KA_RND.md+NOT+path%3A*%2F*_RU_RND.md&type=code) [rnd](https://github.com/search?q=user%3Aslnknrr-dev+path%3A**%2F*_RND.md+NOT+path%3A*%2F*_KA_RND.md+NOT+path%3A*%2F*_RU_RND.md&type=code)) - research and design notes, without the translations
- [crypto-libraries-on-github](https://github.com/search?q=user%3Aslnknrr-dev+topic%3Acrypto-library&type=repositories) ([crypto-libs-on-github](https://github.com/search?q=user%3Aslnknrr-dev+topic%3Acrypto-library&type=repositories) [crypto-libraries](https://github.com/search?q=user%3Aslnknrr-dev+topic%3Acrypto-library&type=repositories)) - cryptography libraries; in [javascript](https://github.com/search?q=user%3Aslnknrr-dev+topic%3Acrypto-library+language%3Ajavascript&type=repositories)

## JavaScript

- [webcryptoapi-impl.js](https://slnknrr-dev.github.io/webcryptoapi-impl-in-javascript/) - [demo](https://slnknrr-dev.github.io/webcryptoapi-impl-in-javascript/) and [tools](https://slnknrr-dev.github.io/webcryptoapi-impl-in-javascript/tools.html) of the Web Crypto API for pages without HTTPS, with the post-quantum algorithms of the Modern Algorithms draft; [source](https://github.com/slnknrr-dev/webcryptoapi-impl-in-javascript), [lessons](https://github.com/slnknrr-dev/webcryptoapi-impl-in-javascript#lessons) that rebuild it, [rnd](https://github.com/slnknrr-dev/webcryptoapi-impl-in-javascript#research-and-design) notes, the [cv](https://github.com/slnknrr-dev/webcryptoapi-impl-in-javascript/blob/main/JAVASCRIPT_CV.md) of what it shows
- [slider.js](https://slnknrr-dev.github.io/sliderjs-lib-in-javascript-for-frontend/) - [demo](https://slnknrr-dev.github.io/sliderjs-lib-in-javascript-for-frontend/) of a zero-config slider that works with any markup, one file with no dependencies; [source](https://github.com/slnknrr-dev/sliderjs-lib-in-javascript-for-frontend)

Code: MIT. Text: CC BY-SA 4.0.
