# Contributing

Thanks for helping. Issues and pull requests are welcome.

## Before you open a pull request

- Keep the change in the style of the file you touch, and keep it to one topic.
- A `.lua` file that ends with `-- built from x.tlua by cfx-lua-ls` is generated: make the change in its `.tlua` (Lua with inline types), run `cfx-lua-ls build <resource folder>` (or `cfx-lua-ls watch <resource folder>` while you work; binary from [cfx-lua-ls](https://github.com/TGIANN/cfx-lua-ls/releases)) and commit both files.
- UI changes go in `tgiann-phone/ui/project/src`; run `bun run build` in `tgiann-phone/ui/project` and commit the new `tgiann-phone/ui/build` with them.
- Do not change the `version` in any `fxmanifest.lua`: versions are set when a release is made.
- Never commit keys, webhooks or server-specific settings.

## License of contributions

TGIANN Phone is released under the [GPL-3.0](LICENSE). TGIANN also uses parts of this code in its other products,
some of which are not open source (for example, `tgiann-phone/ui/project/shared` is built into TGIANN Phone Apps).

By opening a pull request you confirm that:

1. the contribution is your own work, or you have the right to submit it, and
2. it is released under the GPL-3.0 like the rest of this repository, and you also give TGIANN a perpetual,
   worldwide, royalty-free, irrevocable license to use, change and distribute it under other licenses,
   including in closed-source and paid products.

If you can not agree to this, please open an issue that describes the change instead.
