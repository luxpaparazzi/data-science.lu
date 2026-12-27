"""Generate v268 sensor integration artwork only, using the established Atlas palette."""
from pathlib import Path
import runpy, json, csv
A=runpy.run_path(str(Path(__file__).with_name("build-iot-art.py")))
Art,save,boxrel=A["Art"],A["save"],A["boxrel"]
R=A["R"]; NAVY,BLUE,TEAL,AMBER,PALE,MINT,GREY,EDGE=[A[k] for k in ("NAVY","BLUE","TEAL","AMBER","PALE","MINT","GREY","EDGE")]
PURPLE="#654e93"
TITLE="Integrating Sensor Data"
ALT="Home Assistant architecture. An integration connects a device to an entity. Core holds its current state and publishes changes. Dashboards show the state, Recorder stores history and automations can call actions through integrations."
ROWS=[("Device",["A sensor detects motion.","A lamp can receive commands."],NAVY,"sensor_iot_data"),
      ("Integration",["Speaks the device protocol","and exposes entities."],BLUE,"bidirectional_data_integration"),
      ("State machine",["Holds the current state","of each entity."],TEAL,"data_engineering_architecture"),
      ("Event bus",["Delivers state changes","to subscribers."],PURPLE,"batch_streaming_incremental_processing")]
def draw(a,y,narrow=False):
    w=a.w
    if narrow:
        a.banner(12,y,376,45,["Home Assistant architecture"],17)
        for i,(h,ls,c,t) in enumerate(ROWS):
            top=y+60+i*113
            a.card(12,top,376,90,h,ls,c,15,18,t)
            if i<3:a.arrow(200,top+92,200,top+110)
        a.banner(12,y+507,376,93,["Dashboards show current states.","Recorder keeps history.","Automations can call actions."],15)
        return
    gap=32
    cw=(w-36-3*gap)/4
    fs,hs=(20,25) if w>1400 else (16,20)
    a.banner(18,y,w-36,53,["Home Assistant architecture   /   From device updates to actions"],fs+3)
    y+=70
    for i,(h,ls,c,t) in enumerate(ROWS):
        x=18+i*(cw+gap)
        a.card(x,y,cw,125,h,ls,c,fs,hs,t)
        if i<3:a.arrow(x+cw+2,y+65,x+cw+gap-2,y+65)
    y+=146
    a.t(18,y+20,"Three uses of the same state change",fs+2,NAVY,True)
    y+=39
    for i,(h,ls,c) in enumerate([("Dashboard",["Shows motion in the hall","on a phone or web browser."],BLUE),("Recorder",["Saves the change in its database","for later history requests."],TEAL),("Automation",["Checks whether it is dark and calls","the lamp integration to switch on."],PURPLE)]):
        cw=(w-36-2*gap)/3
        a.card(18+i*(cw+gap),y,cw,123,h,ls,c,fs,hs)
def generate():
    topic="integrating_sensor_data"
    path=f"tools-graphs/{topic}.svg"; pp=f"portrait/{topic}.svg"
    a=Art(1600,430,TITLE,ALT);draw(a,12);save(a,path)
    b=Art(400,630,TITLE,ALT);draw(b,12,True);save(b,pp)
    c=Art(1600,570,TITLE,ALT);draw(c,c.header(TITLE,"Home Assistant • Devices, states and actions","share"));save(c,"sharable-infographs/"+path)
    social=Art(1200,630,TITLE,ALT);draw(social,social.header(TITLE,"Home Assistant • Devices, states and actions","social"));save(social,f"sharing-artwork/{topic}_social.svg")
    pin=Art(1000,1500,TITLE,ALT);y=pin.header(TITLE,"Home Assistant • Devices, states and actions","pin")
    content=Art(400,630,TITLE,ALT);draw(content,12,True)
    scale=min(940/400,(1500-y-40)/630)
    pin.parts.append(f'<g transform="translate({(1000-400*scale)/2:.2f} {y+6}) scale({scale:.4f})">'+''.join(content.parts[1:])+'</g>')
    save(pin,f"sharing-artwork/{topic}_pinterest.svg")
    return {**boxrel(a),"portrait":{**boxrel(b),"path":pp,"name":TITLE,"wide":[],"image_alt":ALT},"map_links":[s["target"] for s in a.spots],"image_alt":ALT}
if __name__=="__main__": print(json.dumps(generate(),indent=2))
