# SPDX-License-Identifier: MIT
"""Real Spectacle whole-output recording on the private virtual KWin output.

Do not treat a Wayland buffer or a QML visible flag as proof of visibility:
require the recorded pixels too. No screenshots/recordings leave the fixture.
"""
import json
import os
import pathlib
import re
import subprocess
import sys
import time

log = pathlib.Path(sys.argv[1])
mouse = sys.argv[2]
work = pathlib.Path(os.environ["SO_CAPTURE_WORK"])
assert os.environ["WAYLAND_DISPLAY"] == "smartbar-capture-ci"
assert pathlib.Path(os.environ["XDG_RUNTIME_DIR"]) == work / "runtime"
assert os.environ["SMARTBAR_TEST_PRIVATE_RUNTIME"] == str(work / "runtime")
assert not os.environ.get("DISPLAY") and not os.environ.get("WAYLAND_SOCKET")
assert os.getuid() != 0

def read():
    return log.read_text(errors="replace")

def wait_for(fn, label, seconds=15):
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        result = fn()
        if result:
            return result
        time.sleep(.2)
    raise AssertionError(label)

def click(x, y):
    subprocess.run([mouse, str(x), str(y)], timeout=5, check=True)

def so_point():
    masks = re.findall(r"wl_region[#@]\d+\.add\((\d+),\s*0,\s*(\d+),\s*(\d+)\)", read())
    eligible = [(int(x),int(w),int(h)) for x,w,h in masks if int(x)>0 and 120<=int(w) and 32<=int(h)<=60]
    assert eligible, "no measured bounded Soledad input rectangle"
    x,w,h = eligible[-1]
    return x+w-82, h//2

def mapped_after(text):
    # Require a newly configured, bounded, top-left LayerShell surface with
    # committed buffer. Use actual protocol geometry, not suppressed QML logs.
    for role,surface in re.findall(r"zwlr_layer_shell_v1[#@]\d+\.get_layer_surface\(new id zwlr_layer_surface_v1[#@](\d+), wl_surface[#@](\d+)",text):
        pattern=rf"zwlr_layer_surface_v1[#@]{role}"
        if not re.search(pattern+r"\.set_anchor\(5\)",text):
            continue
        configs=re.findall(pattern+r"\.configure\(\d+,\s*(\d+),\s*(\d+)\)",text)
        margins=re.findall(pattern+r"\.set_margin\((-?\d+),\s*(-?\d+),\s*(-?\d+),\s*(-?\d+)\)",text)
        if not configs or not all(re.search(p,text) for p in [
            pattern+r"\.ack_configure\(",
            rf"wl_surface[#@]{surface}\.attach\(wl_buffer[#@]",
            rf"wl_surface[#@]{surface}\.commit\("]):
            continue
        w,h=map(int,configs[-1])
        if w<200 or h<100:
            continue
        top,_,_,left=map(int,margins[-1]) if margins else (0,0,0,0)
        return (left,top,w,h),surface
    return None

def open_launcher(stage):
    pos = len(read())
    click(*so_point())
    def snapshot():
        text=read()[pos:]
        mapped=mapped_after(text)
        delivered=re.search(r"wl_pointer[#@]\d+\.button\(\d+,\s*\d+,\s*272,\s*1\)",text)
        return mapped if mapped and delivered else None
    try:
        bounds,surface=wait_for(snapshot,stage+": no launcher role/buffer after SO click",10)
    except AssertionError:
        print(stage,read()[pos:][-5000:],flush=True)
        raise
    print(stage,"protocol_bounds=",bounds,"surface=",surface,flush=True)
    assert bounds[1]>=48, "launcher actual layer margin not below SO"
    return bounds,surface

def close_launcher(surface):
    pos=len(read())
    click(*so_point())
    def closed():
        t=read()[pos:]
        return bool(re.search(rf"wl_surface[#@]{surface}\.(destroy\(|attach\(nil)",t))
    wait_for(closed,"launcher did not unmap on second click",10)

def video_running():
    try:
        nodes=json.loads(subprocess.check_output(["pw-dump"],timeout=4))
    except (subprocess.SubprocessError,ValueError):
        return False
    # The only video source and consumer in this private PipeWire instance
    # must be running; mere daemon availability or a Spectacle PID is not enough.
    running=[n.get("info",{}).get("props",{}) for n in nodes
             if n.get("type")=="PipeWire:Interface:Node" and
             n.get("info",{}).get("state")=="running"]
    source=any("Video/Source" in str(p.get("media.class","")) for p in running)
    consumer=any("Stream/Input/Video" in str(p.get("media.class","")) for p in running)
    if source and consumer:
        return True
    return False

def pixel_check(path, bounds, offset_open, offset_close):
    meta=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(path)],timeout=15))
    stream=next(s for s in meta["streams"] if s["codec_type"]=="video")
    duration=float(meta["format"]["duration"])
    x,y,w,h=bounds
    # Crop only the expected launcher, well below the animated island.
    x=max(0,x+8); y=max(48,y+8)
    w=min(w-16,stream["width"]-x); h=min(h-16,stream["height"]-y)
    assert w>=80 and h>=70, "invalid launcher crop"
    raw=subprocess.check_output(["ffmpeg","-v","error","-i",str(path),"-vf",f"crop={w}:{h}:{x}:{y},fps=4,scale=64:48,format=rgb24","-f","rawvideo","-"],timeout=35)
    size=64*48*3
    frames=[raw[i:i+size] for i in range(0,len(raw),size) if len(raw[i:i+size])==size]
    assert duration>=8 and len(frames)>=32, "recording too short"
    # PW running precedes the first sampled frame by a small amount; search
    # only the center of the observed closed/open/closed phases, with margin.
    before=frames[int(1*4):int((offset_open-1)*4)]
    during=frames[int((offset_open+1)*4):int((offset_close-1)*4)]
    after=frames[int((offset_close+1)*4):]
    assert min(len(before),len(during),len(after))>=3, (duration,offset_open,offset_close)
    def diff(a,b):
        return sum(max(abs(a[i+j]-b[i+j]) for j in range(3))>=25
                   for i in range(0,size,3))/(64*48)
    baseline=before[len(before)//2]
    opened=max(diff(baseline,f) for f in during)
    returned=min(diff(baseline,f) for f in after)
    noise=max(diff(baseline,f) for f in before)
    print(f"SO_CAPTURE_PIXELS duration={duration:.2f}s changed={opened:.3f} returned={returned:.3f} baseline_noise={noise:.3f}",flush=True)
    assert opened>=.12 and opened>=noise+.08, "mapped launcher did not visibly alter recorded output"
    assert returned<=max(.07,noise+.03), "launcher crop did not restore after close"

preflight = len(sys.argv) > 3 and sys.argv[3] == "--preflight"
if not preflight:
    baseline,surface=open_launcher("SO_CAPTURE_BEFORE")
    time.sleep(1)
    close_launcher(surface)
assert not video_running(), "unexpected video stream before test"
path=work/"recording.webm"
command=["spectacle","-b","-n","-R","s","-o",str(path)]
with (work/"spectacle.log").open("wb") as output:
    proc=subprocess.Popen(command,stdout=output,stderr=subprocess.STDOUT,env={**os.environ,"WAYLAND_DEBUG":"client"})
    try:
        # Spectacle requests ordinary screen selection, not a permission bypass.
        time.sleep(3)
        assert proc.poll() is None, f"Spectacle exited before screen selection: {proc.returncode}"
        click(int(os.environ["SO_CAPTURE_SELECT_X"]),int(os.environ["SO_CAPTURE_SELECT_Y"]))
        def stream_or_failure():
            if proc.poll() is not None:
                raise AssertionError(f"Spectacle exited during stream creation: {proc.returncode}")
            return video_running()
        try:
            wait_for(stream_or_failure,"Spectacle did not establish live video source/consumer",25)
        except AssertionError:
            nodes=json.loads(subprocess.check_output(["pw-dump"],timeout=4))
            print("SO_CAPTURE_PIPEWIRE_NODES",[(n.get("info",{}).get("state"),n.get("info",{}).get("props",{}).get("media.class"),n.get("info",{}).get("props",{}).get("node.name")) for n in nodes if n.get("type")=="PipeWire:Interface:Node"],flush=True)
            raise
        start=time.monotonic()
        print("SO_CAPTURE_STREAM=running",flush=True)
        time.sleep(4)
        if not preflight:
            offset_open=time.monotonic()-start
            bounds,surface=open_launcher("SO_CAPTURE_DURING")
            time.sleep(5)
            assert video_running(),"capture stream stopped while launcher was open"
            offset_close=time.monotonic()-start
            close_launcher(surface)
            time.sleep(4)
        else:
            assert video_running(),"preflight stream stopped prematurely"
        subprocess.run(command,stdout=output,stderr=subprocess.STDOUT,timeout=15,check=True)
        wait_for(lambda: path.is_file() and path.stat().st_size>1000 and not video_running(),
                 "recording not finalized",25)
        if preflight:
            duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=nw=1:nk=1",str(path)],timeout=10))
            assert duration >= 2, "preflight video too short"
            print("SO_CAPTURE_PREFLIGHT=pass video_seconds=",duration,flush=True)
        else:
            pixel_check(path,bounds,offset_open,offset_close)
    finally:
        if proc.poll() is None:
            proc.terminate()
            try: proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait()
if preflight:
    sys.exit(0)
after,surface=open_launcher("SO_CAPTURE_AFTER")
close_launcher(surface)
print("KWIN_SO_CAPTURE_VERIFIED=before,during,after pixels=pass live_stream=pass")
