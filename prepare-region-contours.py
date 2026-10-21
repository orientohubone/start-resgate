import json, math
from pathlib import Path
from collections import Counter
geo=json.loads(Path('source-data/world-countries.geojson').read_text())
for region in ['brasil','africa','asia']:
 selected=[f for f in geo['features'] if (f['properties']['ADMIN']=='Brazil' if region=='brasil' else f['properties']['CONTINENT']==('Africa' if region=='africa' else 'Asia'))]
 edges=Counter(); originals={}; rings=[]
 for f in selected:
  polys=f['geometry']['coordinates'] if f['geometry']['type']=='MultiPolygon' else [f['geometry']['coordinates']]
  for poly in polys:
   for ring in poly:
    rings.append(ring)
    for a,b in zip(ring,ring[1:]):
     a=tuple(round(v,5) for v in a[:2]);b=tuple(round(v,5) for v in b[:2]);k=tuple(sorted([a,b]));edges[k]+=1;originals[k]=(a,b)
 coast=[originals[k] for k,v in edges.items() if v==1]
 pts=[p for edge in coast for p in edge];lat=sum(p[1] for p in pts)/len(pts);c=math.cos(math.radians(lat));xs=[p[0]*c for p in pts];ys=[-p[1] for p in pts];minx,maxx,miny,maxy=min(xs),max(xs),min(ys),max(ys);scale=min(790/(maxx-minx),540/(maxy-miny));ox=(900-(maxx-minx)*scale)/2;oy=(650-(maxy-miny)*scale)/2
 def xy(p):return ((p[0]*c-minx)*scale+ox,(-p[1]-miny)*scale+oy)
 # Stitch coastline edges into continuous paths so the light follows the border.
 adjacency={}
 for a,b in coast:
  adjacency.setdefault(a,[]).append(b);adjacency.setdefault(b,[]).append(a)
 unused={tuple(sorted([a,b])) for a,b in coast};chains=[]
 while unused:
  a,b=next(iter(unused));chain=[a,b];unused.remove(tuple(sorted([a,b])))
  while True:
   candidates=[p for p in adjacency[chain[-1]] if tuple(sorted([chain[-1],p])) in unused]
   if not candidates:break
   nxt=candidates[0];unused.remove(tuple(sorted([chain[-1],nxt])));chain.append(nxt)
   if nxt==chain[0]:break
  # Extend at the other end when the initial segment was not an endpoint.
  while chain[-1]!=chain[0]:
   candidates=[p for p in adjacency[chain[0]] if tuple(sorted([chain[0],p])) in unused]
   if not candidates:break
   nxt=candidates[0];unused.remove(tuple(sorted([chain[0],nxt])));chain.insert(0,nxt)
  chains.append(chain)
 def line(chain):return 'M'+'L'.join('%.2f %.2f'%xy(p) for p in chain)
 outline=''.join(line(chain) for chain in chains)
 main=max(chains,key=lambda chain:sum(math.dist(xy(a),xy(b)) for a,b in zip(chain,chain[1:])))
 fill=''.join('M'+'L'.join('%.2f %.2f'%xy(p) for p in ring)+'Z' for ring in rings)
 svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 650">
 <title>{region}: mapa pontilhado com luz percorrendo o contorno</title>
 <defs>
 <pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="1.25" fill="#F3CF2C" opacity=".5"/></pattern>
 <linearGradient id="wash" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#F3CF2C" stop-opacity=".1"/><stop offset="1" stop-color="#F3CF2C" stop-opacity=".015"/></linearGradient>
 <filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
 </defs>
 <style>.border-light{{stroke-dasharray:115 885;animation:borderTravel 16s linear infinite}}@keyframes borderTravel{{to{{stroke-dashoffset:-1000}}}}@media(prefers-reduced-motion:reduce){{.border-light{{animation:none;stroke-dasharray:none;opacity:.65}}}}</style>
 <g fill="none" stroke="#F3CF2C" stroke-width="1" opacity=".17"><path d="M55 130V75H145M755 75H845V130M55 520V575H145M755 575H845V520"/><path d="M45 275H95M45 300H75M45 325H85M805 325H855M825 350H855M815 375H855"/></g>
 <path d="{fill}" fill="url(#wash)" fill-rule="evenodd"/>
 <path d="{fill}" fill="url(#dots)" fill-rule="evenodd"/>
 <path d="{outline}" stroke="#F3CF2C" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
 <path class="border-light" d="{line(main)}" pathLength="1000" stroke="#FFDD35" stroke-width="8" fill="none" stroke-linecap="round" filter="url(#glow)" opacity=".8"/>
 <path class="border-light" d="{line(main)}" pathLength="1000" stroke="#FFEA77" stroke-width="2.8" fill="none" stroke-linecap="round"/>
 </svg>'''
 Path(f'public/assets/contour-{region}.svg').write_text(svg)
 print(region,len(coast),'segmentos de contorno')
