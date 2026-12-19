<script lang="ts" module>
  const paths = {
    plus: 'M12 5v14M5 12h14',
    search: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14zM20 20l-4-4',
    sidebar: 'M4 5h16v14H4zM9.5 5v14',
    tabs: 'M3 19V9h6V5h6v4h6v10z',
    list: 'M4 5h16v14H4zM9.5 5v14M12.5 9h5M12.5 12.5h5',
    tabsLayout: 'M4 8h16v11H4zM4 8V5h6v3M12 8V5h4',
    settings: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4',
    trash: 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12',
    copy: 'M9 9h10v10H9zM5 15V5h10',
    download: 'M12 4v11M7 10l5 5l5-5M5 20h14',
    upload: 'M12 15V4M7 9l5-5l5 5M5 20h14',
    check: 'M5 12.5l4.5 4.5L19 7.5',
    close: 'M6 6l12 12M18 6L6 18',
    sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
    moon: 'M20 14.5A8 8 0 0 1 9.5 4A8 8 0 1 0 20 14.5z',
    auto: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 3v18M12 7h4M12 11h5M12 15h4',
    narrow: 'M8 4v16M16 4v16M3 12h2M19 12h2',
    wide: 'M4 4v16M20 4v16M8 12h8M10 9.5L7.5 12l2.5 2.5M14 9.5l2.5 2.5l-2.5 2.5',
    minus: 'M5 12h14',
  } as const;
  export type IconName = keyof typeof paths;
</script>

<script lang="ts">
  let { name, size = 18 }: { name: IconName; size?: number } = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.7"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"><path d={paths[name]} /></svg>

<style>
  svg { flex-shrink: 0; display: block; }
</style>
