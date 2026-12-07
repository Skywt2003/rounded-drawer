declare module 'virtual:device-measurements' {
  const measurementFiles: Record<string, { name: string; url: string }[] | undefined>;
  export default measurementFiles;
}

declare module '*?url&no-inline' {
  const url: string;
  export default url;
}

interface Navigator {
  readonly standalone?: boolean;
}
