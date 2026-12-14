'use client';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { countBeads, makeGrid, parseCrop, rgbColor, type Grid, type Bead } from '../../lib/beads/grid';
import { decodeSource, ImageError, type DecodedSource } from '../../lib/beads/source';
import { track } from '../../lib/shipsite-events';
import { palettes, type PaletteId } from '../../lib/beads/palettes';
import { initialBoardInputs, nominalCalibration, compensate, planBoards, type Calibration, type BoardInputs } from '../../lib/beads/boards';
import type { uiStringsFor } from '../../lib/ui-strings';
type Ui = ReturnType<typeof uiStringsFor>;
const words = (s: string, values: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(values[k]));
const val = (v: string, fallback: number) => Number.isFinite(Number(v)) ? Number(v) : fallback;
const pdfBlob = (bytes: Uint8Array) => new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
export default function BeadTool({ui}:{ui:Ui}) {
 const input=useRef<HTMLInputElement>(null), op=useRef(0);
 const [source,setSource]=useState<DecodedSource>(),[name,setName]=useState(''),[grid,setGrid]=useState<Grid>(),[history,setHistory]=useState<Grid[]>([]);
 const [width,setWidth]=useState('48'),[crop,setCrop]=useState(''),[limit,setLimit]=useState(''),[palette,setPalette]=useState<PaletteId>('mard-221-alfonse-doudou');
 const [drag,setDrag]=useState(false),[busy,setBusy]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[selected,setSelected]=useState<number>(),[editCode,setEditCode]=useState(''),[brush,setBrush]=useState('');
 const [zoom,setZoom]=useState('100');
 const plot=useRef<HTMLDivElement>(null);
 const zoomPercent=Math.max(50,Math.min(300,Number(zoom)||100));
 function resetView(){
   setZoom('100');
   plot.current?.scrollTo(0,0);
 }
 const [exportOpen,setExportOpen]=useState(false),[calibrationOpen,setCalibrationOpen]=useState(false);
 const [board,setBoard]=useState(initialBoardInputs);
 const [corrected,setCorrected]=useState<Calibration>();
 const [printError,setPrintError]=useState('');
 const nominal=nominalCalibration(board, 'a4');
 const effective=corrected ?? nominal.value;
 const plan=useMemo(() => calibrationOpen && grid && effective ? planBoards(grid,board,effective) : undefined,
   [calibrationOpen,grid,board,effective]);
 function changeBoard(key:keyof BoardInputs,value:string){
   if(board[key]===value)return;
   setBoard({...board,[key]:value});
   if(key!=='cols' && key!=='rows' && key!=='pw' && key!=='ph')setCorrected(undefined);
   setPrintError('');
 }
 const decodeOwner = useRef(0);
 const [preview, setPreview] = useState('');
 const [decoding, setDecoding] = useState(false);
 const pendingRun = useRef<'demo' | 'visitor' | null>(null);
 const exporting = useRef(false);
 const [queuedRun, setQueuedRun] = useState(false);
 useEffect(() => () => { ++decodeOwner.current; ++op.current }, []);
 useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview]);
 async function exampleFile() {
   const response = await fetch('/examples/red-apple.jpg');
   if (!response.ok) throw new Error('Example unavailable');
   return new File([await response.blob()], 'Red Apple.jpg', { type: 'image/jpeg' });
 }
 useEffect(() => { void load(exampleFile, true) }, []);
 async function load(inputFile?: File | (() => Promise<File>), runOnLoad = false) {
   if (!inputFile) return;
   const token = ++decodeOwner.current;
   ++op.current;
   pendingRun.current = runOnLoad ? 'demo' : null;
   setQueuedRun(false);
   setDecoding(true);
   setSource(undefined); setPreview(''); setGrid(undefined); setHistory([]);
   setSelected(undefined); setEditCode(''); setBrush(''); setName(''); setError(''); setNotice('');
   setBusy(ui.decoding);
   try {
     const file = typeof inputFile === 'function' ? await inputFile() : inputFile;
     if (decodeOwner.current !== token) return;
     const decoded = await decodeSource(file);
     if (decodeOwner.current !== token) return;
     setSource(decoded); setPreview(URL.createObjectURL(file)); setName(file.name);
   } catch (e) {
     if (decodeOwner.current === token) { pendingRun.current = null; setQueuedRun(false); setError(e instanceof ImageError && e.reason === 'unsupported' ? ui.invalidFile : ui.unreadable) }
   } finally {
     if (decodeOwner.current === token) { setDecoding(false); setBusy('') }
   }
 }
 async function runWith(src: DecodedSource, measure = true){
   const w=val(width,0),max=limit.trim()?Number(limit):undefined,rect=parseCrop(crop,src.width,src.height);
   if(!Number.isInteger(w)||w<1||w>240){setError(ui.invalidWidth);return}
   if(max!==undefined&&(!Number.isInteger(max)||max<1||max>palettes[palette].length)){setError(ui.invalidLimit);return}
   if(!rect){setError(ui.invalidCrop);return}
   if(Math.round(w*rect[3]/rect[2])>480){setError(ui.gridTooTall);return}
   const token=++op.current;
   const event = measure ? {tool:'bead-pattern', attempt_id:crypto.randomUUID()} : undefined;
   setError('');setNotice('');setBusy(ui.sampling);
   if(event)track('task_start',event);
   await new Promise(r=>setTimeout(r,24));
   if(op.current!==token)return;
   try{const next=makeGrid(src.pixels,rect,w,palettes[palette],max);setGrid(next);setHistory([]);setSelected(undefined);setEditCode('');setBrush('');resetView();if(event)track('task_complete',event)}
   catch{setError(ui.processingFailed)}
   finally{setBusy('')}
 }
 async function generate(){
   if(decoding){pendingRun.current='visitor';setQueuedRun(true);return}
   if(busy){++op.current;setBusy('');return}
   const w=val(width,0),max=limit.trim()?Number(limit):undefined;
   if(!Number.isInteger(w)||w<1||w>240){setNotice('');setError(ui.invalidWidth);return}
   if(max!==undefined&&(!Number.isInteger(max)||max<1||max>palettes[palette].length)){setNotice('');setError(ui.invalidLimit);return}
   if(!source){setError('');setNotice(ui.missingImageHint);input.current?.click();return}
   setError('');await runWith(source)
 }
 useEffect(()=>{
   if(!pendingRun.current||decoding||!source)return;
   const measure = pendingRun.current === 'visitor';
   pendingRun.current=null;
   setQueuedRun(false);
   void runWith(source, measure)
 },[decoding,source]);
 function updateGrid(next:Grid){if(!grid)return;setHistory(h=>[...h,grid]);setGrid(next)}
 function editCell(i:number,b:Bead|null){if(!grid)return;const cells=grid.cells.slice();cells[i]=b;updateGrid({...grid,cells})}
 function chooseCode(code:string){const bead=palettes[palette].find(b=>b.code===code);if(selected!==undefined&&bead)editCell(selected,bead)}
 async function download(kind:'png'|'pdf'|'csv'|'calibration'){
   if(exporting.current)return;
   const boardPlan=plan?.value;
   if(kind==='pdf' && !boardPlan)return setPrintError(nominal.error ?? plan?.error ?? '请先生成图纸，再下载分板 PDF。');
   if(kind==='calibration' && !effective)return setPrintError(nominal.error ?? '请核对标称跨距。');
   if(!grid && kind!=='calibration')return;
   exporting.current=true;
   setPrintError('');
   setBusy(ui.downloadPreparing);
   try {
     const p=await import('../../lib/beads/print');
     let file: {blob: Blob; name: string};
     if(kind==='png' && grid)file={blob:await p.pngFile(grid),name:'bead-pattern.png'};
     else if(kind==='csv' && grid){
       const rows=['色号,数量',...countBeads(grid.cells).map(x=>`${x.bead.code},${x.count}`)];
       file={blob:new Blob([rows.join('\n')],{type:'text/csv'}),name:'bead-materials.csv'};
     }
     else if(kind==='pdf' && grid && boardPlan)file={blob:pdfBlob(await p.patternPdf(grid,boardPlan)),name:'bead-boards.pdf'};
     else if(kind==='calibration' && effective)file={blob:pdfBlob(await p.calibrationPdf(effective)),name:'bead-calibration.pdf'};
     else return;
     p.saveFile(file.blob,file.name);
     track('export',{tool:'bead-pattern',format:kind,attempt_id:crypto.randomUUID()});
   }catch{
     if(kind==='pdf'||kind==='calibration')setPrintError(ui.downloadFailed);
     else setError(ui.downloadFailed);
   }finally{exporting.current=false;setBusy('')}
 }
 function applyCalibration(){
   if(!nominal.value)return setPrintError(nominal.error);
   const result=compensate(board,nominal.value);
   if(!result.value)return setPrintError(result.error);
   setCorrected(result.value);
   setPrintError('');
 }
 const counts=grid?countBeads(grid.cells):[],state=busy?'working':error?'error':grid?'success':source?'partial':'empty';
 return <section className={`bead-tool capability${grid?' has-grid':''}`} aria-label={ui.toolName} data-tool="bead-pattern" data-capability="bead-pattern" data-operation="bead-pattern" data-tool-id="bead-pattern" data-state={state}><div className="bead-controls"><div className={`bead-file${drag?' is-dragover':''}`} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);void load(e.dataTransfer.files[0])}}><label htmlFor="source" className="bead-pick">{name?ui.replaceImage:ui.pickImage}</label><input ref={input} id="source" data-tool-input="source" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e=>{void load(e.currentTarget.files?.[0])}}/><span>{name||ui.dropImage}</span><small>{ui.fileTypes}</small></div><div className="capability-actions"><button type="button" className="primary" data-tool-primary data-jtbd-action onClick={()=>void generate()}>{busy||(source?ui.start:ui.missingImage)}</button></div>{busy&&<div role="status" className="bead-progress">{queuedRun?ui.queuedRun:busy}<progress aria-label={busy}/></div>}{notice&&<p role="status" data-tool-notice>{notice}</p>}{error&&<p role="alert" data-tool-error data-tool-output>{error}</p>}<p className="bead-hint">{ui.localImage}</p><div className="bead-example"><button type="button" data-shipsite-example onClick={() => void load(exampleFile)}><img src="/examples/red-apple.jpg" alt="红苹果示例照片" width="36" height="36" />加载示例</button><small data-shipsite-example-credit><a href="https://commons.wikimedia.org/wiki/File:Red_Apple.jpg">&quot;Red Apple&quot;</a> by Abhijit Tembhekar · <a href="https://creativecommons.org/licenses/by/2.0/">知识共享署名 2.0 许可</a> · 预览缩放，图纸像素化</small></div>{preview && <img className="bead-original" src={preview} alt="原图预览" />}
<div className="bead-core"><label>{ui.width}<input id="width" type="number" aria-invalid={(!Number.isInteger(Number(width))||Number(width)<1||Number(width)>240)||undefined} value={width} onChange={e=>setWidth(e.target.value)}/></label><label>{ui.palette}<select id="palette" value={palette} onChange={e=>setPalette(e.target.value as PaletteId)}>{[['mard-221-alfonse-doudou','MARD 221'],['coco-291','COCO 291'],['manman-278','漫漫 278'],['panpan-289','盼盼 289'],['mixiaowo-290','咪小窝 290']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label></div><details className="bead-options" data-more><summary>{ui.options}</summary><div className="bead-options-grid"><label>{ui.crop}<input id="crop" value={crop} placeholder={ui.cropExample} onChange={e=>setCrop(e.target.value)}/></label><button type="button" data-apply-crop onClick={()=>{setError('');setNotice(crop.trim()?'已应用裁切范围':'请输入裁切范围')}}>应用裁切</button><label>{ui.colorLimit}<input id="max-colors" type="number" value={limit} placeholder={ui.allColors} onChange={e=>setLimit(e.target.value)}/></label></div></details></div>{grid&&<div className="bead-result arrive" data-tool-result data-tool-output><div className="bead-result-head">
  <div>
    <h2>{ui.gridTitle}</h2>
    <p>{words(ui.dims,{width:grid.width,height:grid.height})} · {words(ui.quantity,{total:grid.cells.filter(Boolean).length})}</p>
  </div>
  <details className="bead-options bead-view-options" data-more>
    <summary>图纸视图选项</summary>
    <div className="bead-view-controls">
      <label>网格缩放（%） <input id="zoom" type="number" min="50" max="300" step="25" value={zoom}
        onChange={e=>setZoom(e.target.value)} onBlur={()=>setZoom(String(zoomPercent))}/></label>
      {zoomPercent!==100&&<button type="button" onClick={resetView}>查看全图</button>}
    </div>
  </details>
</div>
<div ref={plot} className="bead-plot" tabIndex={0} role="region" aria-label="图纸滚动区">
  <div className={`bead-cells${zoomPercent>100?' show-grid':''}`} role="group" aria-label={ui.gridAria}
    style={{'--bead-cols':grid.width,'--bead-rows':grid.height,'--bead-zoom':zoomPercent/100} as CSSProperties}>
    {grid.cells.map((bead,i)=>{
      const row=Math.floor(i/grid.width),col=i%grid.width;
      return <button type="button" key={i} className="bead-cell" data-cell={`${row+1}-${col+1}`} data-cell-color={bead?.code}
        aria-label={`${words(ui.selectedCell,{row:row+1,col:col+1})}${bead?' '+bead.code:''}`} aria-pressed={selected===i}
        tabIndex={i===(selected??0)?0:-1} style={bead?{backgroundColor:rgbColor(bead)}:undefined}
        onClick={()=>{
          setSelected(i);
          const next=palettes[palette].find(b=>b.code===brush);
          if(next&&next.code!==bead?.code)editCell(i,next);
          setEditCode(next?.code??bead?.code??'');
        }}
        onKeyDown={e=>{
          const delta=e.key==='ArrowLeft'&&col>0?-1:e.key==='ArrowRight'&&col+1<grid.width?1:e.key==='ArrowUp'?-grid.width:e.key==='ArrowDown'?grid.width:0;
          if(delta&&i+delta>=0&&i+delta<grid.cells.length){
            e.preventDefault();setSelected(i+delta);setEditCode(grid.cells[i+delta]?.code??'');
            (e.currentTarget.parentElement?.children[i+delta] as HTMLButtonElement|undefined)?.focus();
          }
        }}/>
    })}
  </div>
</div>
<div className="materials">{counts.map(({bead,count})=><button type="button" key={bead.code} data-color={bead.code}
  aria-pressed={brush===bead.code} onClick={()=>setBrush(brush===bead.code?'':bead.code)}>
  <span className="bead-swatch" aria-hidden="true" style={{backgroundColor:rgbColor(bead)}} />
  <span>{bead.code}</span> <span className="bead-count">{count} 颗</span>
</button>)}</div><div className="edit-row"><span>{selected===undefined?ui.noneSelected:words(ui.selectedCell,{row:Math.floor(selected/grid.width)+1,col:selected%grid.width+1})}</span><select value={editCode} onChange={e=>{setEditCode(e.target.value);chooseCode(e.target.value)}} aria-label={ui.editColor}><option value="">{ui.editColor}</option>{palettes[palette].map(b=><option key={b.code} value={b.code}>{b.code}</option>)}</select><button type="button" data-clear-cell onClick={()=>selected!==undefined&&editCell(selected,null)}>{ui.eraseCell}</button><button type="button" data-undo onClick={()=>{const old=history.at(-1);if(old){setGrid(old);setHistory(history.slice(0,-1))}}}>{ui.undo}</button></div><div className="export-row"><button type="button" data-open-export onClick={()=>setExportOpen(v=>!v)}>{ui.export}</button>{exportOpen&&<div className="export-menu"><button type="button" data-download-png onClick={()=>void download('png')}>{ui.png}</button><button type="button" onClick={()=>void download('csv')}>{ui.csv}</button><button type="button" data-open-calibration onClick={()=>setCalibrationOpen(true)}>{ui.calibrateAndSplit}</button></div>}</div>{calibrationOpen&&<div className="calibration-panel"><h3>{ui.calibrateAndSplit}</h3><p>{ui.calibrationHelp}</p><div className="cal-grid">{([['cols','boardCols','board_cols'],['rows','boardRows','board_rows'],['xi','xIntervals','x_intervals'],['xd','xDistance','x_distance'],['yi','yIntervals','y_intervals'],['yd','yDistance','y_distance'],['xm','xMeasured','x_measured'],['ym','yMeasured','y_measured'],['pw','printWidth','print_width'],['ph','printHeight','print_height']] as const).map(([k,l,id])=><label key={k}>{ui[l]}<input id={id} type="number" value={board[k]} onChange={e=>changeBoard(k,e.target.value)}/></label>)}</div><button type="button" data-download-calibration onClick={()=>void download('calibration')}>{ui.getCalibration}</button><button type="button" data-apply-calibration onClick={applyCalibration}>{ui.runCalibration}</button>{corrected&&<p data-pitch-x>{words(ui.calibration,{x:corrected.pitch.x.toFixed(2),y:corrected.pitch.y.toFixed(2)})}</p>}{corrected&&<p data-pitch-y>{corrected.pitch.y.toFixed(2)} 毫米／格</p>}{!corrected&&effective&&<p>标称格距：横向 {effective.pitch.x.toFixed(2)} 毫米／格，纵向 {effective.pitch.y.toFixed(2)} 毫米／格（未校准）</p>}<button type="button" data-download-boards onClick={()=>void download('pdf')}>{ui.pdf}</button>{(printError||nominal.error||plan?.error)&&<p role="alert">{printError||nominal.error||plan?.error}</p>}{plan?.value&&<p>{words(ui.boardCount,{count:plan.value.boardCount})}</p>}{plan?.value?.tiles.map(s=><div key={s.id} data-print-sheet data-board-id={s.board} data-page-index={s.page}>{words(ui.boardSheet,{board:s.board,page:s.page})}</div>)}</div>}</div>}</section>
}
