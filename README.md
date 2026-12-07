# EduNova — E-Learning Management System (Front-End)

Front-end prototype of an LMS built with **HTML5, CSS3, vanilla JavaScript, Bootstrap 5 and Bootstrap Icons** only.

## Running it

- **Easiest:** open `index.html` in your browser (double-click).
- **Recommended (behaves like a real site):** from this folder run
  `python -m http.server 5500`, then open <http://localhost:5500>.
  (Or use the VS Code "Live Server" extension.)

An internet connection is needed for Bootstrap, Bootstrap Icons and the Google font (loaded from CDNs).

### Demo logins
On `login.html`, pick **Student / Instructor / Admin**, type any email and a password with 6+ characters.
You are sent to that role's dashboard. Every dashboard's profile menu also has a **"Switch demo role"** option.

## Project structure

```
e-learning/
├── index.html               Home page
├── courses.html             Course catalog (search, filters, sorting, pagination)
├── course-details.html      Course details (?id=1..14) + enrollment
├── login.html / register.html / forgot-password.html / reset-password.html
├── 404.html                 Error page
├── student/                 dashboard, my-courses, learning, quiz, assignments,
│                            progress (+certificates), bookmarks, profile (+settings)
├── instructor/              dashboard, courses, create-course (create/edit builder),
│                            students, assignments (review + gradebook), announcements, analytics
├── admin/                   dashboard, users, courses (approval + categories), reports, settings
├── css/
│   ├── style.css            Design system (colors, typography, components) + public pages
│   ├── dashboard.css        Dashboard shell, widgets, charts, learning/quiz/builder UI
│   └── responsive.css       Tablet & mobile adjustments
└── js/
    ├── data.js              ALL sample data + config (brand name, API base URL)
    ├── i18n.js              English / Somali translations
    ├── main.js              Shared helpers, components, toasts, modals, validation, theme
    ├── dashboard.js         Sidebar/topbar rendering, SVG charts, table helper
    ├── quiz.js              Quiz engine (timer, navigation, scoring, review)
    └── pages/               One script per page or area (home, catalog, auth, student,
                             learning, instructor, course-builder, admin)
```

## How it is organised

- **Reusable components:** the public navbar/footer and the dashboard sidebar/topbar are rendered by JavaScript
  (`LMS.components` in `main.js`, `LMS.shell` in `dashboard.js`), so a menu change happens in one place.
  Each page only declares `<body data-role="student" data-page="dashboard" data-root="../">`.
- **Rename the platform:** change `LMS.config.brand` in `js/data.js` (and the `<title>` tags).
- **Design tokens:** all colors, radii and shadows are CSS variables at the top of `css/style.css`.
  Dark mode overrides them under `[data-bs-theme="dark"]`.

## Connecting the backend later

Pages read data only through `LMS.api` in `js/main.js`, which currently returns sample data with a short delay.
To connect a real API, replace each function with a `fetch` call, for example:

```js
getCourses: () => fetch(`${LMS.config.apiBase}/courses`).then(r => r.json()),
```

Forms already validate on the client. The `onValid` handlers in `js/pages/*.js` are where the `POST` / `PUT` requests go.
Changes you make in the prototype (grades, new users and so on) live only in memory and reset on reload.
Bookmarks, notes, lesson progress, theme and language are saved in `localStorage`.

## Somali / English

Add `data-i18n="key"` to any element and put the key in **both** dictionaries in `js/i18n.js`.
The navigation, sidebars, hero section and common UI labels are translated now.
**The Somali strings are a first draft. Have a native speaker on the team review them.**

## Features checklist

Responsive navigation · notifications dropdown · profile dropdown · global search (press `/`) · dark mode ·
language selection · breadcrumbs · toast notifications · confirmation modals · loading skeletons ·
empty states · error states · form validation (with password strength meter) · hover effects · mobile sidebar.
