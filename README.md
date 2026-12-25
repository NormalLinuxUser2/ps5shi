# etaHEN component kit for Windows x64

**No 14.42 payload is included.** This kit builds and checks independent configuration, overlay and FPS components from the unofficial etaHEN 2.5B community source. The firmware gate remains intact. See [compatibility and hardware follow-up](COMPATIBILITY.md) and the [changelog and limitations](CHANGELOG.md).

## Check a local copy of an INI file

From the kit directory in PowerShell, replace the sample path with the path to your copy.

```powershell
.\dist\config-check.exe "C:\path\to\settings.ini"
```

The checker reads one file, lists validation problems without echoing values, and never contacts the console. It checks 16 Boolean settings and the overlay position. The count of checked settings excludes unrecognized keys. Exit codes are 0 for success, 1 for an invalid or unreadable file, and 2 for a usage error. A clean result cannot certify a firmware version or validate every setting. The experimental source uses `config-multifw-experimental.ini` when built with its port option.

## View the report over your home network

DNS maps a name to an address. Node serves the documents over HTTP. No DNS change is required. In the original workspace, run the following from PowerShell to use the Ethernet address observed during testing.

```powershell
Set-Location E:\ps5shi
node .\compat\serve.mjs 192.168.1.103
```

Open [the LAN report](http://192.168.1.103:8080/) on a browser on the same subnet while the command runs. If DHCP assigns a different IPv4 address, substitute the new address in both places. With no argument the server is available only at [localhost](http://127.0.0.1:8080/). Stop with Ctrl+C. If using a copy of the kit, start in its own extracted folder.

Only the report, `/manifest.json` and `/SHA256SUMS` are exposed. No uploads, directory listing, executables, DNS interception or console launch function. No persistent service, DNS settings, router rules or firewall changes are installed. Use a trusted private LAN. If the second device cannot connect, check the local address, network isolation and Windows Firewall's private-network status. Do not forward the port to the internet.

## Reproduce the component build

The pinned inputs are Windows x64, Node.js v24.18.0, Git, PowerShell 7, Windows tar, [Zig 0.14.1](https://ziglang.org/download/) and [PS5 Payload SDK v0.43](https://github.com/ps5-payload-dev/sdk/releases/tag/v0.43). This matches the community release's compiler and SDK. No npm dependencies or global tool installation are needed. Node's exact patch version is recorded in the manifest, so changing that version changes the manifest digest.

Extract the kit ZIP to an empty directory, open PowerShell there and run

```powershell
pwsh -NoProfile -File .\reproduce.ps1
```

The script downloads and validates the two tool archives, checks out the pinned Git revision, builds the original three objects, checks their hashes, applies the included patch, builds the revised components, runs the selected tests and compares output checksums. It also accepts the same predownloaded archives under `.tools/zig.zip` and `.tools/sdk.zip`. The script declines to overwrite an existing checkout. A first run can take several minutes while Zig builds the host runtime.

For the already prepared workspace, use

```powershell
node .\compat\build.mjs
node .\compat\test.mjs
```

`baseline` holds the original objects and hashes. `dist` contains the revised objects, Windows checker, Git patch, manifest and SHA-256 list. The executable is a Windows utility. The three object files require linking and cannot be launched. Rebuilding regenerates the patch from tracked edits under `upstream`. Keep unrelated local edits out of that checkout.

## Evidence and dependencies

- [Before edits](evidence/baseline.txt) records 11 selected upstream checks. [After edits](evidence/tests.txt) records the same 11, with additional overlay assertions, and 10 new tests. No claim is made for the 10 omitted upstream tests.
- [Build log](evidence/build.txt) records object compilation and four C++ syntax checks. [Additional checks](evidence/consumer-checks.txt) cover two unmodified consumers of the changed API. [LAN test](evidence/lan.txt) used an HTTP client on the same Windows machine. The server was stopped after testing.
- [Clean input check](evidence/inputs.txt) lists all 13 missing entries in the [community manifest](https://github.com/GronedWaffel/etahen-11.00-13.60/blob/b604e37a47dab2da840b5c859531de1eceda0ea1/BUILD-INPUTS.json). These include three external binaries and ten target archives. Their absence prevents reproduction of the complete recorded build. The independent component build does not link them. See the [community build notes](https://github.com/GronedWaffel/etahen-11.00-13.60/blob/b604e37a47dab2da840b5c859531de1eceda0ea1/BUILDING.md).
- [Checksums](dist/SHA256SUMS) and [manifest](dist/manifest.json) identify the results. Hashes detect differences from these files. They do not prove provenance or compatibility.

## Rebuild evidence

The [independent build log](evidence/rebuild.txt) records a second checkout in a separate directory on the same Windows PC. It used the two cached, hash-checked tool archives and a fresh Zig build cache. The three baseline objects and all six files in the revised SHA-256 list matched byte for byte. Reproduction on a different machine remains untested.

## Attribution

Original etaHEN by LightningMods and contributors. Community port by GronedWaffel, experimental contribution by ZigZagBoi1, FPS code by OnionHEN and LightningMods, INI header derived from Ben Hoyt's inih. The exact sources are available in the [pinned tree](https://github.com/GronedWaffel/etahen-11.00-13.60/tree/b604e37a47dab2da840b5c859531de1eceda0ea1) plus the included patch and component sources. Preserve the [upstream license](notices/LICENSE), [credits](notices/CREDITS.md) and [inih license](notices/inih-LICENSE.txt). This is a local engineering kit. Review the full corresponding-source and third-party requirements before redistribution.
