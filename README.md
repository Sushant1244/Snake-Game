# SnakeMania

A modern, animated browser snake game with levels, modes, and snake types.

## Features

- Large 24x24 play area
- Polished HUD with score, best score, level, lives, streak, mode, and snake type
- Level progression with obstacle scaling
- Lives system and danger state
- Streak multiplier scoring
- Timed bonus (golden) food
- Mode selector:
  - Classic
  - Survival
  - Zen
- Snake type selector:
  - Cobra
  - Python
  - Viper
  - Boa
- Pause/Resume and quick restart controls
- Responsive layout for desktop and mobile

## Controls

- Arrow keys or WASD: Move
- P: Pause/Resume
- R: Restart

## Project Structure

- `index.html`
- `css/style.css`
- `js/index.js`
- `img/`
- `music/`

## Run

This is a static web project.

1. Open `index.html` in your browser.
2. Or serve it locally with any static server.

Example:

```bash
python3 -m http.server 8080
```

Then open: `http://localhost:8080`

## Notes

- Best score is saved in browser local storage.
- Audio files are loaded from the `music/` directory.
