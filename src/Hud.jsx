// Satellite-scan overlay, used by the 3D mode's intro
export default function Hud({ locked }) {
  return (
    <div className="tw-hud">
      <div className="tw-grid" /><div className="tw-scan" />
      <i className="br tl" /><i className="br tr" /><i className="br bl" /><i className="br bb" />
      <svg className="tw-ret" viewBox="-60 -60 120 120"><circle r="42" /><circle r="5" /><path d="M-58 0H-20M20 0H58M0 -58V-20M0 20V58" /></svg>
      <div className="tw-read">NEO-DIWA SAT-07<br />SECTOR 07-D · ALT 412 KM<br /><b>{locked ? 'TARGET LOCKED' : 'ACQUIRING TARGET…'}</b></div>
    </div>
  )
}
