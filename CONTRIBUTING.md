# Contributing

Contributions are always welcome, no matter how large or small!

We want this community to be friendly and respectful to each other. Please follow it in all your interactions with the project. Before contributing, please read the [code of conduct](./CODE_OF_CONDUCT.md).

## Branching and releases

| Branch            | Purpose                                     | Native SDK channel |
| ----------------- | ------------------------------------------- | ------------------ |
| `main`            | Stable production releases                  | stable             |
| `qa`              | Release staging, merged into `main`         | qa                 |
| `dev`             | Beta testing                                | beta               |
| `feat/*`, `fix/*` | Day-to-day work, always created from `main` | beta               |

The flow is:

1. Create your feature branch from `main`.
2. Open a pull request into `dev` and test the beta build.
3. Once tested, open a pull request from `dev` into `qa` for release staging.
4. After QA sign-off, `qa` is merged into `main`.

The **AdgeistKit release check** runs on every pull request into `main` and `qa`, and fails if the native SDK releases for that branch (stable for `main`, qa for `qa`) have not been published yet.

### Publishing

Pushing to `dev` publishes the package to npm. `qa` and `main` publish only by hand: run the **Publish** workflow (Actions → Publish → Run workflow) and pick the branch. It also runs from `dev`; any other branch is refused.

| Branch | npm version                                   | npm tag  |
| ------ | --------------------------------------------- | -------- |
| `dev`  | `PACKAGE_VERSION-beta.N`, e.g. `0.0.9-beta.3` | `beta`   |
| `qa`   | `PACKAGE_VERSION-qa.N`, e.g. `0.0.9-qa.1`     | `qa`     |
| `main` | `PACKAGE_VERSION`, e.g. `0.0.9`               | `latest` |

`PACKAGE_VERSION` in `src/constants.ts` must be a plain `x.y.z` version. Never add `-beta` to it yourself: the publish workflow adds `-beta.N` on `dev` and `-qa.N` on `qa`, picking the next `N` not yet on npm. Bump `PACKAGE_VERSION` for every new release, because publishing from `main` fails when that version is already on npm. Never edit the `package.json` version by hand; `yarn sync-version` derives it.

Publishing runs only from GitHub Actions (`.github/workflows/publish.yml`), using npm trusted publishing (OIDC). Keep the filename in sync with the npm trusted-publisher settings. A manual run fails instead of skipping when the version is already on npm. Results are posted to Slack via `SLACK_NOTIFICATION_WEBHOOK_URL`.

## Native SDK channels

The native AdgeistKit versions live in `package.json`, pinned separately for each platform:

```json
"adgeistKit": {
  "android": {
    "version": "0.0.0"
  },
  "ios": {
    "version": "0.0.0",
    "url": "https://github.com/the-alter-office/adgeist-publisher-ios-sdk/releases/download/0.0.0/AdgeistKit.xcframework.zip",
    "checksum": "<sha256 of the zip>"
  }
}
```

Each channel maps those pins to a published native SDK:

| Channel | iOS (GitHub release of `adgeist-publisher-ios-sdk`) | Android                                                             |
| ------- | --------------------------------------------------- | ------------------------------------------------------------------- |
| beta    | The pinned pre-release, e.g. `0.0.0-beta.N`         | `ai.adgeist:adgeistkit:0.0.0-beta-SNAPSHOT` from Sonatype snapshots |
| qa      | Newest pre-release `0.0.0-qa.N`                     | `ai.adgeist:adgeistkit:0.0.0-qa-SNAPSHOT` from Sonatype snapshots   |
| stable  | Release `0.0.0`                                     | `ai.adgeist:adgeistkit:0.0.0` from Maven Central                    |

To bump the native SDK versions on `dev`:

- **Android:** change `adgeistKit.android.version` in `package.json`. Gradle reads it at build time, nothing else to run.
- **iOS:** run `yarn update-adgeistkit ios <version>`, then `yarn prepare`. The script updates `version`, `url` and `checksum` together, so don't edit `adgeistKit.ios` by hand.

## Development workflow

This project is a monorepo managed using Yarn workspaces. It contains the following packages:

- The library package in the root directory.
- An example app in the `example/` directory.
- The Expo config plugin in the `plugin/` directory.

To get started with the project, run `yarn` in the root directory to install the required dependencies for each package, then download the iOS native SDK:

```sh
yarn
yarn fetch-adgeistkit   # downloads the iOS AdgeistKit.xcframework (required before pod install)
```

Run the example app:

```sh
yarn example:beta       # or :qa / :prod; sets src/env.ts and starts Metro
yarn example android
yarn example ios
```

JS changes hot-reload. Native changes need a rebuild. Native sources are under `Pods > Development Pods` in Xcode and `@thealteroffice/react-native-adgeist` in Android Studio.

## Environments

| Branch | Environment | npm version  | dist-tag | AdgeistKit (iOS) |
| ------ | ----------- | ------------ | -------- | ---------------- |
| `main` | beta        | `X.Y.Z-beta` | `beta`   | as pinned        |
| `qa`   | qa          | `X.Y.Z-qa.N` | `qa`     | qa               |
| `prod` | prod        | `X.Y.Z`      | `latest` | stable           |

- `src/env.ts` is generated. Change it with `yarn set-env <beta|qa|prod>` or `yarn set-env --domain <url>`.
- Never commit a modified `src/env.ts`. Its committed values are empty strings and CI fills them in. Run `git restore src/env.ts` before committing.
- To release a new version, bump `PACKAGE_VERSION` in `src/constants.ts`. Never edit the `package.json` version by hand; `yarn sync-version` derives it.

## AdgeistKit (iOS native SDK)

The iOS SDK is a prebuilt `AdgeistKit.xcframework`, downloaded from the [adgeist-publisher-ios-sdk releases](https://github.com/the-alter-office/adgeist-publisher-ios-sdk/releases). It is pinned in the `adgeistKit` block of `package.json` (`version`, `url`, `checksum`).

- `yarn fetch-adgeistkit` installs the pinned version into `ios/Frameworks`, checking it against the checksum. It runs as part of `yarn prepare`, and skips the download if that version is already installed.
- `yarn update-adgeistkit <version>` changes the pin. It downloads that release, computes its checksum and rewrites the `adgeistKit` block. It fails if the release doesn't exist.

```sh
yarn update-adgeistkit ios 1.0.26-beta.10
yarn fetch-adgeistkit
```

Since the project relies on Yarn workspaces, you cannot use npm for development. `yarn fetch-adgeistkit` is required before the first `pod install`, because the podspec fails without `AdgeistKit.xcframework`.

The [example app](/example/) demonstrates usage of the library. You need to run it to test any changes you make.

It is configured to use the built library from `lib/`, so after changing the library's JavaScript or TypeScript code, run `yarn prepare` to rebuild it before the example app picks up the change. Native code changes require a rebuild of the example app.

If you want to use Android Studio or Xcode to edit the native code, you can open the `example/android` or `example/ios` directories respectively in those editors. To edit the Objective-C or Swift files, open `example/ios/AdgeistExample.xcworkspace` in Xcode and find the source files at `Pods > Development Pods > @thealteroffice/react-native-adgeist`.

To edit the Java or Kotlin files, open `example/android` in Android Studio and find the source files at `@thealteroffice/react-native-adgeist` under `Android`.

### Stale native builds after updating the package

Gradle caches the generated native module spec in the `build/` folders. After a host app updates `@thealteroffice/react-native-adgeist`, it can keep building against the old spec, so the JS and native sides no longer match. Host apps must clean the build and refresh dependencies after every update:

```sh
cd example/android && ./gradlew clean --refresh-dependencies
```

The same applies to the example app (`example/android`) after changing the codegen specs in `src/specs/` or bumping `adgeistKit.android.version`.

You can use various commands from the root directory to work with the project.

To configure the build for an environment and start the packager:

```sh
yarn example:beta   # or example:qa / example:prod
```

To confirm that the app is running with the new architecture, you can check the Metro logs for a message like this:

```sh
Running "AdgeistExample" with {"fabric":true,"initialProps":{"concurrentRoot":true},"rootTag":1}
```

Note the `"fabric":true` and `"concurrentRoot":true` properties.

Make sure your code passes TypeScript and ESLint. Run the following to verify:

```sh
yarn typecheck
yarn lint
```

To fix formatting errors, run the following:

```sh
yarn lint --fix
```

Remember to add tests for your change if possible.

### Running unit tests

The unit tests run with Jest on Node, so you don't need a simulator, an emulator or the native SDKs. Use Node 20 (see `.nvmrc`) and run `yarn` once to install dependencies.

Run all tests from the root directory:

```sh
yarn test
```

To run one file, pass its path. To run only the tests whose name matches some text, use `-t`:

```sh
yarn test src/__tests__/styleOptions.test.tsx
yarn test -t "fontUrl"
```

`yarn test --watch` re-runs the affected tests as you save.

Tests live in `src/__tests__/` and end in `.test.ts` or `.test.tsx`. Jest uses the `react-native` preset, configured in the `jest` block of `package.json`. Native code doesn't run under Jest, so mock any native component or module your code uses, as `styleOptions.test.tsx` does with the specs in `src/specs`.

The [Unit tests](/.github/workflows/unit-tests.yml) workflow runs `yarn test` on every pull request into `dev`.

Lefthook runs ESLint and `tsc` on commit, and commitlint on the message. Use [conventional commits](https://www.conventionalcommits.org/en) (`fix:`, `feat:`, `refactor:`, `docs:`, `test:`, `chore:`). Keep the header under 100 characters and put the details in the body.
