import json,pathlib,html
root=pathlib.Path(__file__).parent/'public/assets'
geo=json.loads((pathlib.Path(__file__).parent/'source-data/world-countries.geojson').read_text())
def xy(p):return (p[0]+180)*3,(85-p[1])*3
features=[]
for index,f in enumerate(geo['features']):
 props=f['properties']; geometry=f['geometry'];country=props['ADMIN'];continent=props['CONTINENT'];
 if continent=='Antarctica':continue
 fill='#222222' if country=='Brazil' else '#f3cf2c' if continent=='Africa' else '#f58a1f' if continent=='Asia' else '#deded9'
 polys=geometry['coordinates'] if geometry['type']=='MultiPolygon' else [geometry['coordinates']]
 for poly in polys:
  rings=[]
  for ring in poly:
   coords=[xy(p) for p in ring];rings.append('M'+'L'.join(f'{x:.1f},{y:.1f}' for x,y in coords)+'Z')
  motion=f' class="expansion-country" style="animation-delay:-{(index*0.73)%12:.2f}s"' if fill=='#deded9' else ''
  features.append(f'<path d="{"".join(rings)}" fill="{fill}"{motion}/>')
labels={'pt':['Brasil','África','Ásia'],'en':['Brazil','Africa','Asia'],'es':['Brasil','África','Asia'],'fr':['Brésil','Afrique','Asie'],'sw':['Brazili','Afrika','Asia']}
titles={'pt':'Conexões missionárias do Start Resgate','en':'Start Resgate missionary connections','es':'Conexiones misioneras de Start Resgate','fr':'Les liens missionnaires de Start Resgate','sw':'Mahusiano ya misheni ya Start Resgate'}
b=xy([-50,-15]);a=xy([22,0]);s=xy([90,30])
for lang,names in labels.items():
 svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 480" role="img" aria-labelledby="title"><title id="title">{titles[lang]}</title><style>
 .expansion-country{{animation:expansionPulse 12s ease-in-out infinite}}
 .route-reveal{{stroke-dasharray:1000;stroke-dashoffset:1000;animation:routeReveal 12s linear infinite;animation-delay:var(--route-delay,0s)}}
 .route-sequence{{opacity:0;animation:sequenceVisibility 12s linear infinite,routeFlow 6s linear infinite;animation-delay:var(--route-delay,0s),0s}}
 @keyframes routeReveal{{0%{{stroke-dashoffset:1000}}75%,90%{{stroke-dashoffset:0}}90.01%,100%{{stroke-dashoffset:1000}}}}
 @keyframes sequenceVisibility{{0%{{opacity:0}}4%,84%{{opacity:1}}90%,100%{{opacity:0}}}}
 @keyframes routeFlow{{to{{stroke-dashoffset:-36}}}}
 @keyframes expansionPulse{{0%,18%,82%,100%{{fill:#deded9;stroke:#f6f6f3;stroke-width:.6}}45%,55%{{fill:#c3c7c9;stroke:#aeb4b8;stroke-width:1}}}}
 @media(prefers-reduced-motion:reduce){{.expansion-country,.route-reveal,.route-sequence{{animation:none}}.route-reveal{{stroke-dashoffset:0}}.route-sequence{{opacity:1}}}}
 </style><g stroke="#f6f6f3" stroke-width=".6" stroke-linejoin="round">'''+''.join(features)+'</g>'
 direct=f'M{b[0]},{b[1]} Q550,-12 {s[0]},{s[1]}'
 chain=f'M{b[0]},{b[1]} Q480,110 {a[0]},{a[1]} Q690,135 {s[0]},{s[1]}'
 for route_id,route,delay in [('direct-asia',direct,0),('via-africa',chain,1.5)]:
  svg+=f'''<defs><mask id="{route_id}-reveal" maskUnits="userSpaceOnUse" x="0" y="0" width="1080" height="480"><path class="route-reveal" style="--route-delay:{delay}s" d="{route}" pathLength="1000" stroke="white" stroke-width="12" fill="none"/></mask></defs><path class="route-sequence" style="--route-delay:{delay}s" d="{route}" mask="url(#{route_id}-reveal)" fill="none" stroke="#111" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="1 8"/>'''
 for (x,y),label in zip([b,a,s],names):
  svg+=f'<circle cx="{x}" cy="{y}" r="14" fill="#111" opacity=".10"/><circle cx="{x}" cy="{y}" r="6" fill="#111" stroke="white" stroke-width="2"/><rect x="{x-44}" y="{y+18}" width="88" height="32" rx="3" fill="#111"/><text x="{x}" y="{y+40}" fill="white" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" font-weight="600">{label}</text>'
 svg+='</svg>';(root/f'map-{lang}.svg').write_text(svg)
print('Mapas geográficos preparados em cinco idiomas.')
