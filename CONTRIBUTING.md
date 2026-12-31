# Contributing

Tonic is a personal project for Arch Linux. Bug reports and small fixes are welcome. For anything larger, please open an issue before you start. If your change isn't specific to Tonic, it helps more people in [Sidra](https://github.com/wimpysworld/sidra), the project Tonic is based on.

- Report bugs and suggest features under [Issues](../../issues).
- Report vulnerabilities privately; see [Security](SECURITY.md).
- Follow the [Code of Conduct](CODE_OF_CONDUCT.md).
- Your contribution is published under the project's [license](LICENSE).

## Pull requests

1. Create a branch and name it after the change: `<type>/<short-name>`, such as `fix/tray-icon`.
2. Write commit messages as [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), such as `fix(tray): keep the icon after a restart`.
3. If a user would notice the change, add an entry to the changelog.
4. Run `just lint`, `just test`, and `just validate`. GitHub runs the same checks.

[AGENTS.md](AGENTS.md) lists the rules for the code, and [Architecture](docs/ARCHITECTURE.md) explains how it works.

## Changelog and versions

The [changelog](CHANGELOG.md) follows [Keep a Changelog 2.0.0](https://keepachangelog.com/en/2.0.0/). It is for people who use the app, so it isn't a list of commits.

- Add the entry in the same pull request as the change, under `[Unreleased]`, in one of these sections: Added, Changed, Deprecated, Removed, Fixed, Security.
- Describe what is different for the user, not what changed in the code.
- Start the entry with **Breaking:** if something stops working or users have to do something.
- Under Security, start with the CVE number.
- Leave out what users don't notice: tests, documentation, automation, restructured code, and most dependency updates.

Versions follow [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html), `MAJOR.MINOR.PATCH`. They cover what users and other programs rely on: the supported systems, the settings and where they are stored, the format of `custom-theme.json`, the MPRIS interface, and `itms://` links.

| Part | Goes up for |
|---|---|
| MAJOR | Nothing yet. It stays 0 until 1.0 is released on purpose. |
| MINOR | New features and breaking changes |
| PATCH | Fixes only |

To release a version:

1. Choose the number from the entries under `[Unreleased]`.
2. Run `npm version X.Y.Z --no-git-tag-version`. It changes `package.json` and `package-lock.json`.
3. In the changelog, rename `[Unreleased]` to `[X.Y.Z] - YYYY-MM-DD`, add an empty `[Unreleased]` above it, and update the links at the bottom. A test checks that the versions agree.
4. Commit this as `chore(release): X.Y.Z` and merge it.
5. Tag the merge commit and push the tag. Never move a tag that is public.

   ```bash
   git tag -a X.Y.Z -m "vX.Y.Z"
   git push origin X.Y.Z
   ```
6. Publish the tag as a release, with the changelog entry as its text and without files. Until then, GitHub shows the previous version as the latest. In the text, links to files in this repository need their full address.

   ```bash
   gh release create X.Y.Z -R captaindonald/tonic --verify-tag --title X.Y.Z --notes-file notes.md
   ```
