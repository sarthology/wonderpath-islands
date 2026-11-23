# App preview

The screenshot gallery and the interactive Landscape are published under `public/preview/`. The Landscape bundles the app's current React map and sector components with a static sample catalog. The preview makes no API requests.

To refresh the published files, run the following from this repository with the WonderPath app checkout and its dependencies available. Use the Outfit font files from an installed `@fontsource/outfit` package.

```sh
node app-preview/build.cjs ../career-hq /path/to/node_modules/@fontsource/outfit
```

The generator copies the Poppy Sky screenshot gallery from the app checkout. Refresh its saved screenshots there before regenerating if the app screens have changed.
