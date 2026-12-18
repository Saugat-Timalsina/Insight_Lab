"""Independent Phase 10 numerical references; no application imports. Run from repo root."""
import json, math, itertools, hashlib, sys
from pathlib import Path
import numpy as np
import scipy
from scipy import stats

cases=[]
def add(kind, id, x=None, y=None, groups=None, table=None, recipe=None):
    d={'kind':kind,'id':id}
    if x is not None:d['x']=list(map(float,x))
    if y is not None:d['y']=list(map(float,y))
    if groups is not None:d['groups']=[list(map(float,g)) for g in groups]
    if table is not None:d['table']=table
    if recipe:d['recipe']=recipe
    out={}
    if kind=='summary':
        out={k:float(v) for k,v in dict(mean=np.mean(x),median=np.median(x),variance=np.var(x,ddof=1),sd=np.std(x,ddof=1),q1=np.quantile(x,.25,method='linear'),q3=np.quantile(x,.75,method='linear')).items()}
        if recipe:del d['x']
    elif kind=='mean-ci':
        lo,hi=stats.t.interval(.95,len(x)-1,loc=np.mean(x),scale=stats.sem(x));out={'lower':float(lo),'upper':float(hi)}
    elif kind=='pearson':
        a=stats.pearsonr(x,y);z=np.arctanh(a.statistic);w=stats.norm.ppf(.975)/np.sqrt(len(x)-3)
        out={'r':float(a.statistic),'p':float(a.pvalue),'lower':float(np.tanh(z-w)),'upper':float(np.tanh(z+w))}
    elif kind=='regression':
        sx=max(abs(v) for v in x);sy=max(abs(v) for v in y);a=stats.linregress(np.array(x)/sx,np.array(y)/sy);t=stats.t.ppf(.975,len(x)-2)
        out={'slope':float(a.slope*sy/sx),'intercept':float(a.intercept*sy),'r2':float(a.rvalue**2),'p':float(a.pvalue),'slopeSE':float(a.stderr*sy/sx),'lower':float((a.slope-t*a.stderr)*sy/sx),'upper':float((a.slope+t*a.stderr)*sy/sx)}
    elif kind=='spearman':
        rho=stats.spearmanr(x,y).statistic;out={'rho':float(rho)}
        if len(x)<=7:
            values=[abs(stats.spearmanr(x,z).statistic) for z in itertools.permutations(y)]
            out['p']=sum(v>=abs(rho)-1e-12 for v in values)/len(values)
    elif kind in ['welch','paired']:
        a=stats.ttest_ind(x,y,equal_var=False) if kind=='welch' else stats.ttest_rel(x,y);ci=a.confidence_interval()
        out={'difference':float(np.mean(x)-np.mean(y)),'t':float(a.statistic),'df':float(a.df),'p':float(a.pvalue),'lower':float(ci.low),'upper':float(ci.high)}
        if kind=='paired':out['dz']=float(np.mean(np.array(x)-y)/np.std(np.array(x)-y,ddof=1))
    elif kind=='anova':
        a=stats.f_oneway(*groups);grand=np.mean(np.concatenate(groups));between=sum(len(g)*(np.mean(g)-grand)**2 for g in groups);within=sum(np.sum((np.array(g)-np.mean(g))**2) for g in groups)
        out={'f':float(a.statistic),'p':float(a.pvalue),'ssBetween':float(between),'ssWithin':float(within),'eta2':float(between/(between+within))}
    elif kind=='chi':
        a=stats.chi2_contingency(table,correction=False);out={'stat':float(a.statistic),'df':float(a.dof),'v':float(math.sqrt(a.statistic/(np.sum(table)*(min(np.shape(table))-1))))}
        d['sparse']=bool(np.any(a.expected_freq<5))
        if not d['sparse']:out['p']=float(a.pvalue)
    d['expected']=out;cases.append(d);return out

summary=add('summary','worked-descriptive',[2,4,4,6])
add('mean-ci','worked-mean-ci',[2,4,4,6])
add('summary','constant-summary',[7,7,7])
add('summary','offset-summary',[1e9+i for i in [0,1,3,5,9,16]])
add('summary','twenty-thousand-summary',np.arange(1,20001),recipe={'start':1,'step':1,'n':20000})
x=[0,1,2,3,4,5];y=[32,31,29,30,27,25]
pearson=add('pearson','shade-pearson',x,y);regression=add('regression','shade-regression',x,y)
add('regression','extreme-reciprocal-units',np.array(x)*1e-80,np.array(y)*1e80)
add('spearman','fresh-tied-exact',[1,1,2,3,3,5],[3,1,1,4,5,5])
add('spearman','fresh-tied-large',[j%19 for j in range(701)],[(j*13)%29 for j in range(701)])
add('welch','unequal-groups',[2,3,6],[1,4,5,8,9])
add('welch','constant-versus-variable',[2,2,2],[1,4,5,8,9])
before=[2,4,5,7,8];after=[3,5,7,8,11];paired=add('paired','worked-paired',before,after)
add('anova','unequal-three-groups',groups=[[2,3,6],[1,4,5,8,9],[7,8,9,11]])
add('chi','dense-two-by-two',table=[[12,18],[20,10]])
add('chi','sparse-withhold',table=[[1,0],[0,2]])
provenance={'date':'2026-12-18','generator':'scripts/phase10-statistical-reference.py','python':sys.version.split()[0],'numpy':np.__version__,'scipy':scipy.__version__,'applicationImports':False,'conventions':'Sample ddof=1; Type 7 linear quartiles; two-sided tests; chi-square correction=False; 95% intervals; exact labeled-pair Spearman enumeration for n=6; sparse inference intentionally withheld.'}
fixture={'provenance':provenance,'methods':cases}
examples=[{'id':'measurements','title':'Describe four fictional measurements','columns':['unit','value'],'rows':[[f'u{i+1}',v] for i,v in enumerate([2,4,4,6])],'expected':summary,'meanCI':cases[1]['expected']}, {'id':'shade','title':'Explore a fictional shade–temperature association','columns':['site','shade_hours','temperature_c'],'rows':[[f's{i+1}',a,b] for i,(a,b) in enumerate(zip(x,y))],'expected':pearson,'regression':regression}, {'id':'paired','title':'Compare five fictional before/after pairs','columns':['unit','before','after'],'rows':[[f'u{i+1}',a,b] for i,(a,b) in enumerate(zip(before,after))],'expected':paired}]
if __name__=='__main__':
    destination=Path(sys.argv[1]) if len(sys.argv)>1 else Path('.')
    for folder in ['tests/fixtures','src/content','public/verification']: (destination/folder).mkdir(parents=True,exist_ok=True)
    (destination/'tests/fixtures/phase10-reference.json').write_text(json.dumps(fixture,indent=2,allow_nan=False)+'\n')
    (destination/'src/content/verification-examples.json').write_text(json.dumps({'provenance':provenance,'examples':examples},indent=2,allow_nan=False)+'\n')
    for e in examples:
        csv=','.join(e['columns'])+'\n'+'\n'.join(','.join(map(str,row)) for row in e['rows'])+'\n'
        (destination/f"public/verification/{e['id']}.csv").write_text(csv)
    print(json.dumps({'cases':len(cases),'examples':len(examples),'comparisons':sum(len(c['expected']) for c in cases)}))
