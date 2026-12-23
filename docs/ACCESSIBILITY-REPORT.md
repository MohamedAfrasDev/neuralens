# Accessibility report

2026-12-23. Target: WCAG 2.2 AA. **This is not a statement of conformance.** Only automated and scripted checks were
done. Nobody has used it with a screen reader, a switch or magnification, and no child has tested it.

| Check | Result |
|---|---|
| axe-core, WCAG A/AA and best-practice rules, 43 Lifestyle pages with every section open | No violations |
| Contrast calculated for 8,178 text elements in Science mode | All at least 4.5:1 (3:1 for large text). One flag was a false alarm: light text on a filled circle |
| Keyboard: home page order, visible focus, opening a category, moving the day slider | Pass |
| Reduced motion | The day steps between still pictures; breathing does not animate |
| No WebGL | A notice appears and the marked areas are listed in words |
| 390 px wide | No sideways scrolling |

axe could not judge contrast through the slightly see-through panels, so it was run with solid panels and contrast
was also calculated separately.

## Built in

- Sliders say the time and activity. Timelines also have buttons, a list and time fields.
- Marks always have a label as well as a colour; data sources differ by border style.
- **Turn** replaces dragging. Buttons are at least 44 px high except the timeline's blocks and links to sources.
- Read aloud never starts by itself.

## Fixed during testing

Skipped heading levels, small source links, a menu that hid sections on narrow windows, a header overlap at
1280–1300 px, and a clock described upside down to screen readers.

## Known limits

- On a phone, short blocks on the day timeline are only a few pixels wide. The slider and the activity list do the
  same job.
- On short windows the day's side panels scroll inside themselves.
- Only Chrome was tested, not Safari, Firefox or a real phone.
