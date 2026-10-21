# Afeez Akande · Data Scientist

Source for **[freezyhub.github.io](https://freezyhub.github.io/)**, my portfolio website.

| Project | Tools | Case study | Live page |
|---|---|---|---|
| [UK Street-Level Crime, 2010–2021](https://github.com/Freezyhub/Uk-Crime-Data-Analysis-using-Pyspark) | PySpark, pandas, Matplotlib, pytest | [uk-crime.html](https://freezyhub.github.io/uk-crime.html) | [Dashboard](https://freezyhub.github.io/Uk-Crime-Data-Analysis-using-Pyspark/) |
| [Freezy Stores 2022 Review](https://github.com/Freezyhub/Multistore-data-analysis-with-excel) | Excel modelling, SUMIFS, board reporting | [freezy-stores.html](https://freezyhub.github.io/freezy-stores.html) | [Dashboard](https://freezyhub.github.io/Multistore-data-analysis-with-excel/) |
| [FreezyStore Database](https://github.com/Freezyhub/Bookstore-database-using-Sql) | MySQL, triggers, stored procedures | [bookstore-database.html](https://freezyhub.github.io/bookstore-database.html) | [Live demo](https://freezyhub.github.io/Bookstore-database-using-Sql/) |

## Pages

| File | Page |
|---|---|
| `index.html` | Home |
| `about.html` | About: story, experience, skills, credentials |
| `projects.html` | All projects |
| `uk-crime.html`, `freezy-stores.html`, `bookstore-database.html` | One case study per project |
| `contact.html` | Contact form and details |
| `assets/css/styles.css` | All styling for every page |
| `assets/js/site.js` | Mobile menu, copy-email button, contact form |

Plain HTML and CSS with no build step. Open any `.html` file in a browser to preview it.

## How to edit

- **Text:** open the page in VS Code (or Notepad), find the words and type over them.
- **Colours and fonts:** change the values at the top of `assets/css/styles.css`. For example, `--green: #12493D;` is the main green and `--amber: #C98A1B;` is the accent. One change updates every page.
- **Header and footer:** these are repeated at the top and bottom of each page, so update them in all seven files.

### Add your photo

Save a portrait photo (about 800 × 1000 px, JPG) as `assets/img/headshot.jpg`. The About page shows it automatically; until then it shows your initials.

### Add LinkedIn

In `contact.html`, find the commented-out LinkedIn block, remove the `<!--` and `-->` around it, and put your profile link in.

### Receive form messages directly (optional)

At the moment, the contact form opens the visitor's email app with the message filled in. To have messages delivered to your inbox without that step:

1. Create a free account at [formspree.io](https://formspree.io) and make a form. You get a URL like `https://formspree.io/f/abcdwxyz`.
2. In `contact.html`, change `<form class="form-card" id="contact-form" …>` to include `action="https://formspree.io/f/abcdwxyz" method="POST"`.

## Publishing

GitHub Pages serves this site from the `main` branch of the repository `Freezyhub/Freezyhub.github.io`. Push to `main` and the site updates within a minute or two.
