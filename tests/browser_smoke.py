"""Real Chromium browser smoke check; run with Python Playwright installed."""
import json, os, threading
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':1000},device_scale_factor=1)
    errors=[]
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.goto(url,wait_until='networkidle')
    page.wait_for_function('window.BloodHonor !== undefined')
    assert page.locator('.phase').count()==9
    assert page.locator('.phase:not([disabled])').count()==1
    assert page.locator('.wing').count()==4
    assert page.locator('#artBtn img').evaluate('(img)=>img.complete && img.naturalWidth>0')
    page.locator('#artBtn').click()
    assert page.locator('#artDialog').is_visible()
    page.locator('#artDialog .close-dialog').click()
    assert page.locator('#audioToggle').inner_text()=='Sound: OFF'
    page.locator('#audioToggle').click()
    page.wait_for_function("BloodHonor.audio().enabled && !BloodHonor.audio().loading")
    assert page.locator('#audioToggle').inner_text()=='Sound: ON'
    page.locator('#settingsBtn').click()
    page.locator('#musicToggle').click()
    assert not page.evaluate('BloodHonor.audio().music')
    page.locator('#effectsToggle').click()
    assert not page.evaluate('BloodHonor.audio().effects')
    page.locator('#effectsToggle').click()
    page.locator('#audioPreview').click()
    page.locator('#audioMaster').click()
    assert not page.evaluate('BloodHonor.audio().enabled')
    assert page.locator('#audioToggle').inner_text()=='Sound: OFF'
    page.locator('#musicToggle').click()
    page.locator('#difficulty').select_option('recruit')
    page.locator('#settingsDialog .close-dialog').click()
    page.locator('[data-wing=delta]').click()
    assert 'active' in page.locator('[data-wing=delta]').get_attribute('class')
    page.screenshot(path='/tmp/blood-honor-home.png',full_page=True)
    page.locator('button[data-act=start]').click()
    page.wait_for_timeout(200)
    snap=lambda:page.evaluate('BloodHonor.snapshot()')
    assert snap()['state']=='playing'
    assert snap()['ship']['faction']=='fleet' and snap()['ship']['craft']=='bird-of-prey'
    assert len(snap()['allies'])==3
    assert all(a['faction']=='fleet' and a['craft']=='bird-of-prey' for a in snap()['allies'])
    assert 'DEATHSTAR INTERCEPTORS' in page.locator('.faction-legend').inner_text()
    x=snap()['ship']['x']
    page.keyboard.down('a')
    page.wait_for_timeout(350)
    page.keyboard.up('a')
    assert snap()['ship']['x']<x-25
    page.keyboard.down('c')
    page.wait_for_timeout(200)
    assert snap()['ship']['cloak']
    assert all(a['cloak'] for a in snap()['allies'])
    page.keyboard.up('c')
    page.keyboard.press('e')
    page.wait_for_timeout(100)
    assert snap()['ship']['pulses']==2
    page.keyboard.press('p')
    assert snap()['state']=='paused'
    t=snap()['time']
    page.wait_for_timeout(200)
    assert snap()['time']==t
    page.locator('button[data-act=resume]').click()
    page.wait_for_timeout(100)
    assert snap()['state']=='playing'
    page.locator('#gameCanvas').scroll_into_view_if_needed()
    page.screenshot(path='/tmp/blood-honor-game.png')
    # Real movement, no injected score or altered engine state.
    page.mouse.move(10,10)
    for target in snap()['objects']:
        for _ in range(150):
            s=snap()
            if s['state']!='playing' or next(o for o in s['objects'] if o['n']==target['n'])['done']: break
            p=s['ship']; dx=target['x']-p['x'];dy=target['y']-p['y']
            ks=[]
            if abs(dx)>11:ks.append('d' if dx>0 else 'a')
            if abs(dy)>11:ks.append('s' if dy>0 else 'w')
            for k in ks:page.keyboard.down(k)
            page.keyboard.down('space')
            page.wait_for_timeout(95)
            for k in ks:page.keyboard.up(k)
            page.keyboard.up('space')
        else: raise AssertionError('Could not collect objective')
    page.wait_for_timeout(200)
    assert snap()['state']=='victory',snap()
    assert snap()['cleared']==[0]
    assert snap()['unlocked'][1]
    page.locator('button[data-act=next]').click()
    assert snap()['selected']==1 and snap()['state']=='playing'
    page.reload(wait_until='networkidle')
    assert snap()['selected']==1 and snap()['unlocked'][1]
    assert snap()['cleared']==[0]
    assert not errors,errors
    # Locked buttons and injected click events cannot skip maps.
    page.evaluate("""localStorage.setItem('blood-honor-fusion-v1',JSON.stringify({cleared:[],wing:'alpha',difficulty:'recruit',last:8}))""")
    page.reload(wait_until='networkidle')
    assert snap()['selected']==0
    assert snap()['unlocked']==[True]+[False]*8
    for i in range(1,9):
        button=page.locator(f'[data-phase="{i}"]')
        assert button.is_disabled()
        button.evaluate("(el)=>el.dispatchEvent(new MouseEvent('click',{bubbles:true}))")
    assert snap()['selected']==0 and snap()['state']=='standby'
    page.locator('[data-phase="0"]').click()
    assert snap()['state']=='playing'
    page.keyboard.press('p')
    assert page.locator('.phase:not([disabled])').count()==0
    page.locator('[data-phase="8"]').evaluate("(el)=>el.dispatchEvent(new MouseEvent('click',{bubbles:true}))")
    assert snap()['selected']==0 and snap()['state']=='paused'
    # A saved successful finale reloads the terminal screen, never the first map.
    page.evaluate("""localStorage.setItem('blood-honor-fusion-v1',JSON.stringify({cleared:[0,1,2,3,4,5,6,7,8],last:8,finalResult:{score:8000,time:50,kills:10}}))""")
    page.reload(wait_until='networkidle')
    assert snap()['campaignComplete'] and snap()['selected']==8 and snap()['state']=='victory'
    assert snap()['finalStation']['phase']=='destroyed'
    assert page.locator('.phase:not([disabled])').count()==0
    assert page.locator('#launchBtn').is_disabled() and page.locator('#restartBtn').is_disabled()
    assert page.locator('[data-act="next"]').count()==0
    assert not errors,errors
    mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1)
    mobile.on('pageerror',lambda error: errors.append(str(error)))
    mobile.goto(url,wait_until='networkidle')
    assert mobile.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    mobile.locator('button[data-act=start]').click()
    assert mobile.locator('#touchControls').is_visible()
    mobile.screenshot(path='/tmp/blood-honor-mobile.png',full_page=True)
    assert not errors,errors
    browser.close()
server.shutdown()
print('Browser smoke passed: briefing, settings, wing selection, input, pulse, cloak, pause, real mission clear, checkpoint reload, sequential locks and persistent terminal victory, mobile layout and touch controls.')
