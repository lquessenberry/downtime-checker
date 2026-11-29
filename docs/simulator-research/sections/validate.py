import re,sys
t=open(sys.argv[1]).read()
secs=re.split(r'^===== SECTION \d+ =====\s*$',t,flags=re.M)[1:]
secs=[re.split(r'^===== END',s,flags=re.M)[0] for s in secs]
req=['ID','NAME','TYPE','SPREADS_PERSON_TO_PERSON','AGENT','CLASS_LINE','FACTS','OVERVIEW','WHAT_IT_DOES_IN_THE_BODY','SYMPTOMS','HOW_IT_SPREADS','TREATMENT','PROTECTIVE_ACTIONS','PERSON_STEPS','SPREAD_STEPS','HISTORY','PINS_ORIGIN','PINS_DEVELOPED','PINS_POSSESSION','SOURCES']
sm=['R0_LOW','R0_TYPICAL','R0_HIGH','R0_SETTING','SERIAL_INTERVAL_DAYS','CONTAGIOUS_FROM','INFECTIOUS_PERIOD_DAYS','CFR_WITH_CARE','CFR_WITH_CARE_SETTING','CFR_WITHOUT_CARE','CFR_WITHOUT_CARE_SETTING','DAYS_FROM_FIRST_CASE_TO_INTERVENTIONS','INTERVENTION_R_REDUCTION_PERCENT','DAYS_TO_CONTROL_AFTER_INTERVENTIONS','LARGEST_OUTBREAK_NAME','LARGEST_OUTBREAK_CASES','LARGEST_OUTBREAK_DEATHS','LARGEST_OUTBREAK_DURATION_DAYS','SPREAD_MODEL_SOURCES']
def block(s,k):
    m=re.search(r'^'+k+r':(.*?)(?=^[A-Z][A-Z0-9_]+:|\Z)',s,flags=re.M|re.S)
    return m.group(1).strip() if m else None
bad=['LD50','lethal dose','infectious dose','synthes','culturing','weaponiz','dissemination']
for s in secs:
    i=block(s,'ID'); sp=block(s,'SPREADS_PERSON_TO_PERSON'); print('==',i,sp)
    miss=[k for k in req if block(s,k) in (None,'')]
    spread=sp in('yes','limited')
    if spread: miss+=[k for k in sm if block(s,k) in (None,'')]
    print(' missing:',miss)
    ps=[l for l in (block(s,'PERSON_STEPS') or '').split('\n') if re.match(r'\d\.',l)]
    ss=[l for l in (block(s,'SPREAD_STEPS') or '').split('\n') if re.match(r'\d\.',l)]
    print(' person steps',len(ps),'spread steps',len(ss))
    for l in ps:
        f=[x.strip() for x in l.split('|')]
        if len(f)!=6: print('  person step bad fields:',l[:70])
    if spread:
        nn=[l.split('|')[0] for l in ps if l.split('|')[-1].strip()=='NONE' and l.split('|')[-2].strip()=='NONE']
        print('  steps with no untreated_days:',len(nn),'of',len(ps),'(only last allowed)')
    for l in ss:
        f=[x.strip() for x in l.split('|')]
        if len(f)!=3 or not re.fullmatch(r'\d+',f[1]) : print('  spread step bad:',l[:80])
        elif len(f[2])>320: print('  caption >320:',f[0],len(f[2]))
    days=[int(l.split('|')[1]) for l in ss if len(l.split('|'))==3 and l.split('|')[1].strip().isdigit()]
    if days!=sorted(days): print('  spread days not increasing',days)
    for k in ['CFR_WITH_CARE','CFR_WITHOUT_CARE','R0_LOW','R0_TYPICAL','R0_HIGH','SERIAL_INTERVAL_DAYS','INTERVENTION_R_REDUCTION_PERCENT','DAYS_FROM_FIRST_CASE_TO_INTERVENTIONS','DAYS_TO_CONTROL_AFTER_INTERVENTIONS','INFECTIOUS_PERIOD_DAYS']:
        v=block(s,k)
        if v is not None and not re.fullmatch(r'[\d.]+',v.split('\n')[0].strip()): print('  non-number',k,'=',v[:50])
    for l in (block(s,'HISTORY') or '').split('\n'):
        if l.strip() and l.count('|')!=6: print('  history fields',l.count('|')+1,':',l[:60])
        elif l.strip():
            f=[x.strip() for x in l.split('|')]
            try: float(f[3]);float(f[4])
            except: print('  history lat/lon bad:',f[0])
            if not f[6].startswith('http'): print('  history no url:',f[0])
    for k in ['PINS_ORIGIN','PINS_DEVELOPED']:
        print(' ',k,(block(s,k) or '')[:60].replace('\n',' '))
    pos=[l for l in (block(s,'PINS_POSSESSION') or '').split('\n') if l.strip()]
    print('  possession lines',len(pos),pos[0][:70] if pos else '')
    for l in pos:
        if l.strip()!='NOT_APPLICABLE' and l.count('|')!=6: print('   possession fields bad:',l[:70])
    so=[l for l in (block(s,'SOURCES') or '').split('\n') if l.strip()]
    nu=[l[:50] for l in so if 'http' not in l]
    print('  sources',len(so),'no url:',nu)
    for w in bad:
        if re.search(w,s,flags=re.I): print('  SAFETY word:',w)
