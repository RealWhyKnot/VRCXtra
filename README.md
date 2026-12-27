<p align="center">
  <img src=".github/assets/banner.png" alt="VRCXtra" width="100%">
</p>

<p align="center">
  <a href="https://github.com/RealWhyKnot/VRCXtra/releases/latest"><img src=".github/assets/download.svg" alt="Download VRCXtra"></a>
  <a href="CONTRIBUTING.md#building-and-testing"><img src=".github/assets/building.svg" alt="Build guide"></a>
  <a href="https://github.com/RealWhyKnot/VRCXtra/issues"><img src=".github/assets/issues.svg" alt="Issues"></a>
</p>

<p align="center">
  <a href="https://github.com/RealWhyKnot/VRCXtra/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/RealWhyKnot/VRCXtra?label=release&amp;style=flat-square&amp;labelColor=242429&amp;color=a13e2b"></a>
  <a href="https://github.com/RealWhyKnot/VRCXtra/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/RealWhyKnot/VRCXtra/total?label=downloads&amp;style=flat-square&amp;labelColor=242429&amp;color=73463f"></a>
</p>

VRCXtra is a fork of VRCX made to fix everyday UI annoyances and save VRChat data that stock VRCX and VRChat drop.

## Install

Download from the [latest release](https://github.com/RealWhyKnot/VRCXtra/releases/latest).

| Build             | File                                                 |
| ----------------- | ---------------------------------------------------- |
| Windows installer | `VRCXtra_<version>_Setup_x64.exe` (64-bit)           |
| Windows portable  | `VRCXtra_<version>.zip` (unzip and run `VRCX.exe`)   |
| Linux             | `VRCXtra_<version>_x64.AppImage` or `arm64.AppImage` |

There are no prebuilt macOS releases yet, so Mac users need to [build from source](CONTRIBUTING.md#building-on-macos).

If VRCX is already installed on your PC, VRCXtra copies your database to a separate file on first start, checks it, and adds the indexes it needs. Your original VRCX database stays as-is.

## What's changed

### Connections and saved history

VRChat throws away old profile info whenever someone changes their bio, pronouns, tags, or badges, and stock VRCX doesn't tie your old instance joins together. VRCXtra keeps those profile changes locally, along with avatars you've seen in worlds, edits to your favorites, past friend requests, and invite replies.

Under **Social -> Connections**, you can check shared visits with friends or people you haven't added yet, see old display names from before you became friends, and click a visit to check who else was there.

![Connections](.github/assets/connections.png)

**Social -> Who You Meet** adds tabs for people you keep bumping into, friend meetups, time online together, and vote kicks.

### Navigation, filters, and dialogs

Press **Ctrl+K** anywhere to jump to a page like Game Log or Friend Log, or search friends, avatars, worlds, and groups from one bar.

![Quick Search](.github/assets/quick-search.png)

Logs and favorites use stackable filter chips and a **Columns** button so you can hide columns you don't need.

![Game Log](.github/assets/game-log.png)

In **My Avatars**, clicking an avatar opens its details page and **Wear** switches into it. Links that open dialogs use underlines or arrows, and the sidebar shrinks down on smaller windows.

Dialogs include avatar analysis cards, a group's next event, VRC+ status on user profiles, and faces for everyone listed in an instance. API requests sit in per-endpoint queues and slow down when VRChat rate-limits them.

### Instance Browser

**Instance Browser** filters active public instances by region, category, or tags. Open the **Sightings** tab to look up older instances in the Instance Log by world, host, or player.

![Instance Browser](.github/assets/instance-browser.png)

## Building

See [Building and testing](CONTRIBUTING.md#building-and-testing).

[Report a bug](https://github.com/RealWhyKnot/VRCXtra/issues/new) · [Security policy](.github/SECURITY.md)

## License

MIT, same as VRCX. See [LICENSE](LICENSE).
