const rotate = 'M20.25 16v-2.5A8.25 8.25 0 0 0 12 5.25H7.5M10.5 2.25l-3 3 3 3'

const paths = {
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  archive: 'M5 3h9l5 5v13H5zM14 3v5h5M10 3v2h2v2h-2v2h2v2h-2v2m0 0h3v4h-3z',
  zoomIn: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6M7 10h6m-3-3v6',
  zoomOut: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6M7 10h6',
  fullscreen: 'M13.5 3.75h6.75v6.75m0-6.75-6.5 6.5M10.5 20.25H3.75V13.5m0 6.75 6.5-6.5',
  exitFullscreen: 'M20.25 10.25h-6.5v-6.5m0 6.5 6.5-6.5M3.75 13.75h6.5v6.5m0-6.5-6.5 6.5',
  flipX: 'M12 2v20M8 5 2 19h6zM16 5l6 14h-6z',
  flipY: 'M2 12h20M5 8l14-6v6zM5 16l14 6v-6z',
  close: 'M5 5l14 14M5 19 19 5',
}

export type IconName = keyof typeof paths | 'rotateLeft' | 'rotateRight'

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="fv-icon" viewBox="0 0 24 24" width="1em" height="1em"
      fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" focusable="false">
      {name === 'rotateLeft' || name === 'rotateRight' ? (
        <g transform={name === 'rotateRight' ? 'translate(24 0) scale(-1 1)' : undefined}>
          <path d={rotate} />
          <rect x="3.75" y="11.25" width="10.5" height="9" rx="1.5" />
        </g>
      ) : <path d={paths[name]} />}
    </svg>
  )
}
