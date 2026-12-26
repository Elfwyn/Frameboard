[Frontend guide](../../README.md) / [Application startup](../README.md)

# Global styles

Define shared fonts, theme colors and the responsive layout of the storyboard.

[index.css](index.css) sets the cascade order. Start in [base.css](base.css) for fonts and [header.css](header.css) for theme tokens. The row layout lives in [sheet.css](sheet.css) and [fields.css](fields.css). Check [responsive.css](responsive.css) when changing column widths.

[tracks.css](tracks.css) and [strips.css](strips.css) align media with scene rows. Component-specific styles live beside their Vue components.
