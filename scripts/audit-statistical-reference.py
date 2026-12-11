import json,random,math,itertools,sys
from pathlib import Path
import numpy as np,scipy
from scipy import stats,special
rng=np.random.default_rng(819271)
methods=[]; probs=[]
def add(kind,id,x,y=None,groups=None,table=None):
 d={'kind':kind,'id':id};out={}
 if x is not None:d['x']=list(map(float,x))
 if y is not None:d['y']=list(map(float,y))
 if groups is not None:d['groups']=[list(map(float,g)) for g in groups]
 if table is not None:d['table']=table
 if kind=='summary':
  out={k:float(v) for k,v in {'mean':np.mean(x),'median':np.median(x),'variance':np.var(x,ddof=1),'sd':np.std(x,ddof=1),'q1':np.quantile(x,.25,method='linear'),'q3':np.quantile(x,.75,method='linear')}.items()}
 elif kind=='pearson':
  r=stats.pearsonr(x,y);out={'r':float(r.statistic),'p':float(r.pvalue)}
  z=math.atanh(r.statistic);w=stats.norm.ppf(.975)/math.sqrt(len(x)-3);out.update(lower=math.tanh(z-w),upper=math.tanh(z+w))
 elif kind=='spearman':
  rho=stats.spearmanr(x,y).statistic;out={'rho':float(rho)}
  if len(x)<=7:
   vals=[abs(stats.spearmanr(x,p).statistic) for p in itertools.permutations(y)];out['p']=sum(v>=abs(rho)-1e-12 for v in vals)/len(vals)
 elif kind=='regression':
  sx=max(abs(v) for v in x);sy=max(abs(v) for v in y);r=stats.linregress(np.array(x)/sx,np.array(y)/sy);t=stats.t.ppf(.975,len(x)-2);out={'slope':float(r.slope*sy/sx),'intercept':float(r.intercept*sy),'p':float(r.pvalue),'slopeSE':float(r.stderr*sy/sx),'interceptSE':float(r.intercept_stderr*sy),'slopeLower':float((r.slope-t*r.stderr)*sy/sx),'slopeUpper':float((r.slope+t*r.stderr)*sy/sx),'r2':float(r.rvalue*r.rvalue)}
 elif kind=='welch':
  r=stats.ttest_ind(x,y,equal_var=False);ci=r.confidence_interval();out={'difference':float(np.mean(x)-np.mean(y)),'t':float(r.statistic),'df':float(r.df),'p':float(r.pvalue),'lower':float(ci.low),'upper':float(ci.high)}
 elif kind=='paired':
  r=stats.ttest_rel(x,y);ci=r.confidence_interval();out={'difference':float(np.mean(np.array(x)-y)),'t':float(r.statistic),'df':float(r.df),'p':float(r.pvalue),'lower':float(ci.low),'upper':float(ci.high),'dz':float(np.mean(np.array(x)-y)/np.std(np.array(x)-y,ddof=1))}
 elif kind=='anova':
  r=stats.f_oneway(*groups);grand=np.mean(np.concatenate(groups));ssb=sum(len(g)*(np.mean(g)-grand)**2 for g in groups);ssw=sum(sum((np.array(g)-np.mean(g))**2) for g in groups);out={'f':float(r.statistic),'p':float(r.pvalue),'ssBetween':float(ssb),'ssWithin':float(ssw),'eta2':float(ssb/(ssb+ssw))}
 elif kind=='chi':
  r=stats.chi2_contingency(table,correction=False);n=np.sum(table);out={'stat':float(r.statistic),'df':float(r.dof),'p':float(r.pvalue),'v':float(math.sqrt(r.statistic/(n*(min(np.array(table).shape)-1))))};d['sparse']=bool(np.any(r.expected_freq<5))
 d['expected']=out;methods.append(d)
for n in [4,7,31,113]:
 x=rng.normal(size=n);y=.45*x+rng.normal(size=n)
 for kind in ['summary','pearson','regression','paired']:add(kind,f'{kind}-normal-{n}',x,y)
 add('welch',f'unequal-{n}',x,rng.normal(1,7,n+19));add('anova',f'unbalanced-{n}',None,groups=[x,rng.normal(1,.5,n+3),rng.normal(-1,2,2*n)])
add('summary','large-offset',[1e12+v for v in [0,.25,.75,1.5,2,4,9]])
add('summary','tiny-scale',[v*1e-90 for v in [-7,-2,0,1,3,15]])
add('pearson','opposite-scales',np.arange(1,16)*1e-90,np.array([3,2,7,5,6,8,10,9,12,10,14,16,13,17,18])*1e90)
add('regression','opposite-scales',np.arange(1,16)*1e-90,np.array([3,2,7,5,6,8,10,9,12,10,14,16,13,17,18])*1e90)
add('spearman','tied-exact',[1,1,2,4,4,9],[3,1,2,3,8,8])
add('spearman','tied-asymptotic',[float(j%17) for j in range(603)],[float((j*7)%23) for j in range(603)])
add('welch','one-constant',[3,3,3],[2,3,6,7,11,12])
add('chi','dense-unbalanced',None,table=[[11,47,19],[35,13,24]])
add('chi','sparse',None,table=[[0,1,0],[1,0,2]])
for df in [1,2.5,30,500,19998,40000]:
 for t in [1e-8,.2,1,2,12,100]:probs.append({'kind':'student','args':[t,df],'expected':float(stats.t.sf(t,df))})
 for c in [.9,.95,.99]:probs.append({'kind':'critical','args':[c,df],'expected':float(stats.t.ppf((1+c)/2,df))})
for d1,d2 in [(1,1),(2,19),(7,19992),(40000,40000)]:
 for f in [.0001,.5,1,4,100]:probs.append({'kind':'f','args':[f,d1,d2],'expected':float(stats.f.sf(f,d1,d2))})
for a in [.5,1,8,200,40000]:
 for x in [.001,a,max(.001,a-math.sqrt(a)),a+math.sqrt(a),a*3]:probs.append({'kind':'gamma','args':[a,x],'expected':float(special.gammaincc(a,x))})
r={'provenance':{'created':'2026-12-10','generator':'Independent Phase 8 NumPy/SciPy calls, new RNG seed 819271, no application imports or existing fixtures','python':sys.version.split()[0],'numpy':np.__version__,'scipy':scipy.__version__,'conventions':'Two-sided tests; chi-square correction=False; Type 7 (linear); 95% intervals; exact labeled-pair Spearman enumeration for tied n=6. Relative tolerances separately applied.'},'methods':methods,'probabilities':probs}
Path('tests/fixtures/audit-statistics-reference.json').write_text(json.dumps(r,indent=2,allow_nan=False)+'\n');print({'methods':len(methods),'probabilities':len(probs)})
