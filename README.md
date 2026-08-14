# Ian's Exet plugins

Third-party plugins for [Exet](https://github.com/viresh-ratnakar/exet).

This repository is included in Exet as a git submodule at
`plugins/ians_exet_plugins/`. To initialize after cloning Exet:

```bash
git submodule update --init plugins/ians_exet_plugins
```

Enable plugins under **Edit → Plugins** in Exet and reload.

## Plugins

| Plugin | Description |
|--------|-------------|
| **rebus** | Multi-letter grid cells (rebus entries) |

## Layout

```
ians_exet_plugins/
  rebus/
    plugin.json       # metadata
    plugin.js         # implementation
    plugin.css        # optional styles
```

## Support

Issues and feature requests for these plugins belong in this repository, not
the core Exet project.
