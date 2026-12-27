"""Generate wearables and integration artwork."""
from pathlib import Path
import importlib.util, json, subprocess
P=Path(__file__).parent
spec=importlib.util.spec_from_file_location('art',P/'build-iot-art.py')
base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
Art,R,NAVY,TEAL,BLUE,PALE,MINT,GREY,AMBER,EDGE,WHITE = (getattr(base,k) for k in ['Art','R','NAVY','TEAL','BLUE','PALE','MINT','GREY','AMBER','EDGE','WHITE'])
mb=json.loads((R/'sample_data/wearables/storage_benchmark.json').read_text())
sizes=[(n,v/1e6) for n,v in mb['sizes_bytes'].items()]
titles={'wearables_fitness_data':'Wearables & Fitness Data','bidirectional_data_integration':'Bidirectional Data Integration'}
subs={'wearables_fitness_data':'Data available through cloud APIs','bidirectional_data_integration':'Read, reconcile, validate and publish selectively'}
alts={'wearables_fitness_data':'Activity summaries, sensor readings, GPS tracks, training plans, daily activity, sleep, body measurements and activity details. Devices sync with a fitness platform. An importer sends an authorised request to its cloud API and receives JSON records or a recording file.',
'bidirectional_data_integration':'External records enter a validated canonical store through read adapters. Analysis may produce an output, which is reviewed and mapped to an authorised write endpoint; save the acknowledgement and destination ID. Source device A17 changes from 12,000 to 12,100 metres, leaving one current row. A stable outbound ID prevents duplicate creation when the API supports upsert.'}
paths={'wearables_fitness_data':'data-preparation-graphs/wearables_fitness_data.svg','bidirectional_data_integration':'data-engineering-graphs/bidirectional_data_integration.svg'}
dims={'wearables_fitness_data':(1600,684,400,807),'bidirectional_data_integration':(1600,555,400,795)}
# The display and Pin use different layouts but describe the same cloud flow.
kinds = (
    ('Activity summaries','Sport, start time, duration, distance and ascent','data_structures_storage_formats'),
    ('Sensor readings','Heart rate, speed, cadence and power over time','time_series_preparation'),
    ('GPS tracks','Coordinates and altitude at each recorded point',None),
    ('Training plans','Scheduled workouts, intervals and target intensity',None),
    ('Daily activity','Steps, active minutes and energy expenditure',None),
    ('Sleep and recovery','Sleep intervals, stages and heart rate variability',None),
    ('Body measurements','Weight, body fat and blood pressure',None),
    ('Activity details','Laps, splits, pauses and sport-specific metrics',None),
)
def centre(a,x,y,label,fs,c=NAVY,b=False):
    a.t(x,y,label,fs,c,b,'middle')
def arrow(a,x,y,u,v,col,size):
    from math import atan2, cos, sin
    ang=atan2(v-y,u-x)
    a.line(x,y,u-size*.4*cos(ang),v-size*.4*sin(ang),col,size*.2)
    a.parts.append('<polygon points="'+ ' '.join(f'{a:.2f},{b:.2f}' for a,b in [(u,v)]+[(u-size*cos(ang+side),v-size*sin(ang+side)) for side in (-.43,.43)])+'" fill="'+col+'"/>')
def strip(a,x,y,w,h,one,two,fs,hs,bg,fg,sub,target=None):
    a.rect(x,y,w,h,bg,None,9)
    centre(a,x+w/2,y+h*.415,one,hs,fg,True)
    centre(a,x+w/2,y+h*.747,two,fs,sub)
    if target:a.mark(target,x,y,w,h)
def wear(a,y,narrow=False,compact=False):
    if narrow:
        a.t(12,y+17,'Data available from fitness platforms',17,NAVY,True)
        for k,(label,desc,target) in enumerate(kinds):
            top=y+33+k*52
            theme=BLUE if k<4 else TEAL
            a.rect(12,top,4,39,theme,None,2)
            a.t(25,top+15,label,16,theme,True)
            a.t(25,top+35,desc,13.6)
            if target:a.mark(target,12,top,376,43)
        top=y+455
        a.t(12,top+16,'How an importer retrieves fitness data',17,NAVY,True)
        x,w=12,376
        strip(a,x,top+31,w,59,'Connected devices','Watches, sensors and scales',14,16,NAVY,WHITE,'#d7f0ff')
        arrow(a,200,top+94,200,top+121,BLUE,9)
        a.t(213,top+112,'Sync',14,BLUE,True)
        strip(a,x,top+124,w,59,'Fitness platform','Cloud API',14,16,PALE,BLUE,NAVY,'web_api_data_import')
        arrow(a,102,top+265,102,top+188,BLUE,10)
        arrow(a,295,top+188,295,top+265,TEAL,10)
        a.rect(13,top+204,175,44,WHITE,None,0)
        a.rect(210,top+204,175,44,WHITE,None,0)
        centre(a,102,top+221,'Authorised',14,BLUE,True)
        centre(a,102,top+239,'request',14,BLUE,True)
        centre(a,295,top+221,'JSON records',14,TEAL,True)
        centre(a,295,top+239,'or recording file',14,TEAL,True)
        strip(a,x,top+269,w,59,'Data importer','Validate units and activity IDs',14,16,MINT,TEAL,NAVY,'data_quality_integration_harmonization')
        return
    q=.75 if compact else 1
    a.t(20*q,y+31*q,'Data available from fitness platforms',30*q,NAVY,True)
    for k,(label,desc,target) in enumerate(kinds):
        x=(20+(k//4)*797)*q;top=y+(59+92*(k%4))*q
        col=BLUE if k<4 else TEAL
        a.rect(x,top,6*q,64*q,col,None,3)
        a.t(x+22*q,top+24*q,label,27*q,col,True)
        a.t(x+22*q,top+58*q,desc,23*q)
        if target:a.mark(target,x,top,752*q,74*q)
    a.line(20*q,y+423*q,1580*q,y+423*q,EDGE,1.5)
    a.t(20*q,y+475*q,'How an importer retrieves fitness data',30*q,NAVY,True)
    top=y+506*q
    strip(a,20*q,top,342*q,139*q,'Connected devices','Watches, sensors and scales',23*q,27*q,NAVY,WHITE,'#d7f0ff')
    arrow(a,380*q,top+73*q,533*q,top+73*q,BLUE,15*q)
    centre(a,456*q,top+56*q,'Sync',23*q,BLUE,True)
    strip(a,550*q,top,307*q,139*q,'Fitness platform','Cloud API',23*q,27*q,PALE,BLUE,NAVY,'web_api_data_import')
    centre(a,1035*q,top+23*q,'Authorised request',23*q,BLUE,True)
    arrow(a,1190*q,top+43*q,877*q,top+43*q,BLUE,15*q)
    arrow(a,877*q,top+94*q,1190*q,top+94*q,TEAL,15*q)
    centre(a,1035*q,top+132*q,'JSON records or recording file',23*q,TEAL)
    strip(a,1210*q,top,370*q,139*q,'Data importer','Validate units and activity IDs',23*q,27*q,MINT,TEAL,NAVY,'data_quality_integration_harmonization')

def wear_pin(a,y):
    # Larger type, full-width rows and vertical request / response paths.
    a.t(28,y+43,'Data available from fitness platforms',38,NAVY,True)
    for k,(label,desc,target) in enumerate(kinds):
        top=y+72+95*k
        col=BLUE if k<4 else TEAL
        a.rect(28,top,7,72,col,None,3)
        a.t(54,top+27,label,32,col,True)
        a.t(54,top+66,desc,28)
    a.line(28,y+840,972,y+840)
    a.t(28,y+897,'How an importer retrieves fitness data',38,NAVY,True)
    strip(a,28,y+925,944,93,'Connected devices','Watches, sensors and scales',27,31,NAVY,WHITE,'#d7f0ff')
    arrow(a,500,y+1026,500,y+1075,BLUE,15)
    a.t(523,y+1060,'Sync',27,BLUE,True)
    strip(a,28,y+1084,944,93,'Fitness platform','Cloud API',27,31,PALE,BLUE,NAVY)
    centre(a,267,y+1229,'Authorised request',27,BLUE,True)
    centre(a,689,y+1229,'JSON records or recording file',27,TEAL)
    arrow(a,114,y+1250,114,y+1185,BLUE,16)
    arrow(a,906,y+1185,906,y+1250,TEAL,16)
    strip(a,28,y+1258,944,93,'Data importer','Validate units and activity IDs',27,31,MINT,TEAL,NAVY)

def bidi(a,y,narrow=False,compact=False):
    w=a.w
    if narrow:
        x=12;cw=w-24
        items=[('Read adapter',['Bounded pull · webhook · file','Fetch changes after a cursor'],NAVY,'web_api_data_import'),
               ('Canonical store',['Validate and upsert on source + ID','A17: 12,000 → 12,100 m; one row'],BLUE,'batch_streaming_incremental_processing'),
               ('Analytics / review',['Derive an output; approve its use','Keep measured and planned data apart'],TEAL,'data_quality_integration_harmonization'),
               ('Write adapter',['Map payload · check scope','Stable outbound ID → acknowledgement'],AMBER,'pipeline_orchestration_reliability')]
        for i,(h,ls,c,t) in enumerate(items):
            a.card(x,y,cw,102,h,ls,c,14,17,t)
            if i<3:a.arrow(w/2,y+105,w/2,y+121)
            y+=124
        a.banner(x,y,cw,96,['Confirm upstream cursor after commit.','Confirm outbound result before retry.','Avoid echoing your own write-back.'],14)
        y+=110
        a.card(x,y,cw,92,'Separate permissions',['Read access ≠ write permission','Never publish credentials or fixtures.'],NAVY,14,17)
    else:
        fs=23 if w>=1400 else 16;hs=27 if w>=1400 else 21
        x=18; gap=20;cw=(w-2*x-3*gap)/4
        items=[('Read adapter',['Bounded pull · file','Webhook → fetch'],NAVY,'web_api_data_import'),
               ('Canonical store',['Validate · source + ID','A17 → one current row'],BLUE,'batch_streaming_incremental_processing'),
               ('Analyse / review',['Derive selected output','Approve intended use'],TEAL,'data_quality_integration_harmonization'),
               ('Write adapter',['Map payload · scope','Send · verify receipt'],AMBER,'pipeline_orchestration_reliability')]
        for i,(h,ls,c,t) in enumerate(items):
            xx=x+i*(cw+gap);a.card(xx,y,cw,140,h,ls,c,fs,hs,t)
            if i<3:a.arrow(xx+cw+2,y+75,xx+cw+gap-2,y+75)
        a.card(x,y+165,(w-54)/2,130,'Incoming correction',['A17: 12,000 m → 12,100 m','Same source + ID, newer revision; one current row.'],BLUE,fs,hs)
        a.card(x+(w-54)/2+18,y+165,(w-54)/2,130,'Outgoing result',['Stable external ID → destination ID','Reconcile an uncertain response before retry.'],AMBER,fs,hs)
        a.banner(x,y+317,w-36,110,['Close the loop only after an acknowledgement.','Read access does not imply write permission; do not re-import and re-export your own record.'],fs)
def draw_art(only=None):
    meta={}
    for id,draw in [('wearables_fitness_data',wear),('bidirectional_data_integration',bidi)]:
        if only and id!=only:continue
        w,h,pw,ph=dims[id];title,alt=titles[id],alts[id];path=paths[id]
        a=Art(w,h,title,alt);draw(a,12);base.save(a,path)
        b=Art(pw,ph,title,alt);draw(b,12,True);pp=f'portrait/{id}.svg';base.save(b,pp)
        share=f'sharable-infographs/{path}';c=Art(w,h+140,title,alt);draw(c,c.header(title,subs[id],'share'));base.save(c,share)
        social=Art(1200,630,title,alt);draw(social,social.header(title,subs[id],'social'),False,True)
        base.save(social,f'sharing-artwork/{id}_social.svg')
        pin=Art(1000,1500,title,alt);py=pin.header(title,subs[id],'pin')
        if id=='wearables_fitness_data':
            wear_pin(pin,py)
        else:
            content=Art(400,ph,title,alt);draw(content,12,True)
            scale=min(940/400,(1500-py-30)/ph);tx=(1000-400*scale)/2
            pin.parts.append(f'<g transform="translate({tx:.2f} {py}) scale({scale:.4f})">'+''.join(content.parts[1:])+'</g>')
        base.save(pin,f'sharing-artwork/{id}_pinterest.svg')
        meta[id]={**base.boxrel(a),'portrait':{**base.boxrel(b),'path':pp,'name':title,'wide':[],'image_alt':alt},'path':path,'share_path':share,'png_path':f'png/{id}.png','map_links':[x['target'] for x in a.spots],'image_alt':alt}
    return meta
def render(only=None):
    for id in titles:
        if only and id!=only:continue
        for src,dst,w in [(f'sharable-infographs/{paths[id]}',f'png/{id}.png',2000),
                          (f'sharing-artwork/{id}_social.svg',f'png/{id}_social.png',1200),
                          (f'sharing-artwork/{id}_pinterest.svg',f'png/{id}_pinterest.png',1000)]:
            subprocess.run(['inkscape',str(R/src),'--export-filename='+str(R/dst),'--export-width='+str(w)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
if __name__=='__main__':
    print(json.dumps(draw_art(),indent=2));render()
