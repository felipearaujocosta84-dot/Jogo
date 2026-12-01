import json,struct,sys
def load(p):
    b=open(p,'rb').read()
    magic,ver,ln=struct.unpack('<III',b[:12])
    l0,t0=struct.unpack('<II',b[12:20])
    j=json.loads(b[20:20+l0])
    return j,len(b)
for p in sys.argv[1:]:
    j,n=load(p)
    print('=====',p.split('/')[-1],n)
    print('asset',j.get('asset'))
    print('extUsed',j.get('extensionsUsed'),'extReq',j.get('extensionsRequired'))
    print('nodes',len(j['nodes']),'meshes',len(j.get('meshes',[])),'materials',len(j.get('materials',[])),'textures',len(j.get('textures',[])),'images',len(j.get('images',[])))
    for m in j.get('meshes',[]):
        for pr in m['primitives']:
            acc=j['accessors'][pr['attributes']['POSITION']]
            print(' mesh',m.get('name'),'verts',acc['count'],'attrs',list(pr['attributes'].keys()),'targets',len(pr.get('targets',[])))
    for mt in j.get('materials',[]): print(' mat',mt.get('name'),list(mt.get('pbrMetallicRoughness',{}).keys()), [k for k in mt if k.endswith('Texture')])
    for im in j.get('images',[]):
        bv=j['bufferViews'][im['bufferView']]; print(' img',im.get('name'),im.get('mimeType'),bv['byteLength'])
    for s in j.get('skins',[]):
        names=[j['nodes'][i].get('name') for i in s['joints']]
        print(' skin joints',len(names)); print('  ',names)
    for a in j.get('animations',[]):
        mx=0
        for s in a['samplers']:
            acc=j['accessors'][s['input']]; mx=max(mx,acc['max'][0])
        tg=set(c['target']['path'] for c in a['channels'])
        print(' anim %-40s dur=%.2fs channels=%d paths=%s'%(a.get('name'),mx,len(a['channels']),tg))
    sc=j['scenes'][j.get('scene',0)]
    def walk(i,d=0):
        nd=j['nodes'][i]
        if d<4: print('  '*d+'node',nd.get('name'),'mesh' if 'mesh' in nd else '','skin' if 'skin' in nd else '',nd.get('scale',''),nd.get('rotation',''),nd.get('translation',''))
        for c in nd.get('children',[]): 
            if d<3: walk(c,d+1)
    for r in sc['nodes']: walk(r)
