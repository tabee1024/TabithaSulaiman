import { useEffect, useRef, useState } from 'react';
import portrait from '../../assets/images/about-portrait.webp';
import asciiPortrait from '../../assets/images/ascii-portrait.webp';
import { mountAsciiPortrait } from '../home/asciiPortrait';

function AsciiPortrait() {
  const stage = useRef(null);
  const toggle = useRef(null);
  const [color, setColor] = useState(false);
  useEffect(() => mountAsciiPortrait(stage.current, toggle.current, asciiPortrait, setColor), []);
  return <>
    <div className="ts-about-ascii" ref={stage} role="img" aria-label="ASCII interpretation of Tabitha Sulaiman's portrait artwork">
      <canvas className="ascii-mono" aria-hidden="true" />
      <canvas className="ascii-color" aria-hidden="true" />
      <span className="ts-about-ascii-fallback">Portrait artwork unavailable.</span>
    </div>
    <button className="ts-about-ascii-toggle" ref={toggle} type="button" aria-pressed={color} aria-label="Color ASCII portrait">{color ? 'Mono' : 'Color'} <span aria-hidden="true">{color ? '◑' : '◐'}</span></button>
  </>;
}

export default function AboutPortrait() {
  const [mode, setMode] = useState('mono');
  return <div className="ts-about-portrait">
    <div className="ts-about-portrait-stage" data-tone={mode}>
      {mode === 'ascii' ? <AsciiPortrait /> : <img src={portrait} alt="Stylized portrait artwork of Tabitha Sulaiman" width="308" height="317" />}
    </div>
    <div className="ts-about-portrait-modes" role="group" aria-label="Portrait treatment">
      {[['mono','B&W'],['color','Color'],['ascii','ASCII']].map(([value,label]) => <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}>{label}</button>)}
    </div>
  </div>;
}
