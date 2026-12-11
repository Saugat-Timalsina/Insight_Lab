"""Original fixtures generated independently with SciPy; never an app dependency."""
import json, math
from pathlib import Path
import scipy
import scipy.stats as st
import scipy.special as sp
import numpy as np
prob=[]
for conf in [.9,.95,.99]:prob.append(dict(kind='normalCritical',args=[conf],expected=float(st.norm.ppf((1+conf)/2))))
for z in [.1,.5,1,1.5,10,100,10000]:prob.append(dict(kind='logGamma',args=[z],expected=float(sp.gammaln(z))))
for df in [1,2,3,7.3,20,100,1000,19998]:
 for t in [-3,-1,0,1e-8,1e-4,.5,2,10,50]:prob.append(dict(kind='studentSurvival',args=[t,df],expected=float(st.t.sf(t,df))))
 for conf in [.9,.95,.99]:prob.append(dict(kind='studentCritical',args=[conf,df],expected=float(st.t.ppf((1+conf)/2,df))))
for df1,df2 in [(1,1),(2,7),(7,19992),(1,19998)]:
 for f in [0,.01,.5,1,5,100]:prob.append(dict(kind='fSurvival',args=[f,df1,df2],expected=float(st.f.sf(f,df1,df2))))
for df in [1,2,5,12,81]:
 for chi in [0,.1,1,5,50,300]:prob.append(dict(kind='chiSurvival',args=[chi,df],expected=float(st.chi2.sf(chi,df))))
methods=[]
for a,b in [([1,2,3,4,5],[2,4,6,8,10]),([1,2,8],[2,3,5,9,12,15]),([10,10,10],[9,10,12,15])]:
 a,b=np.array(a,dtype=float),np.array(b,dtype=float);r=st.ttest_ind(a,b,equal_var=False);ci=r.confidence_interval(.95)
 methods.append(dict(kind='welch',a=a.tolist(),b=b.tolist(),expected=dict(difference=float(a.mean()-b.mean()),t=float(r.statistic),df=float(r.df),p=float(r.pvalue),lower=float(ci.low),upper=float(ci.high))))
for x,y in [([1,2,4,6,9],[2,2,5,4,8]),([1e12+1,1e12+2,1e12+4,1e12+6,1e12+9],[2,2,5,4,8]),([-3,-1,2,4,5],[4,2,5,10,8])]:
 r=st.linregress(x,y);p=st.pearsonr(x,y);ci=p.confidence_interval(.95);paired=st.ttest_rel(x,y);pci=paired.confidence_interval(.95)
 methods.append(dict(kind='regression',x=x,y=y,expected=dict(slope=float(r.slope),intercept=float(r.intercept),slopeSE=float(r.stderr),interceptSE=float(r.intercept_stderr),p=float(r.pvalue),r2=float(r.rvalue**2))))
 methods.append(dict(kind='pearson',x=x,y=y,expected=dict(r=float(p.statistic),p=float(p.pvalue),lower=float(ci.low),upper=float(ci.high))))
 if max(map(abs,x))<1e10:methods.append(dict(kind='paired',a=x,b=y,expected=dict(t=float(paired.statistic),df=float(paired.df),p=float(paired.pvalue),difference=float(np.mean(np.array(x)-np.array(y))),lower=float(pci.low),upper=float(pci.high))))
for groups in [[[1,2,3],[2,4,6],[5,6,7]],[[1,2],[1,2,3,4],[2,3,4,5,9]]]:
 r=st.f_oneway(*groups);methods.append(dict(kind='anova',groups=groups,expected=dict(f=float(r.statistic),p=float(r.pvalue))))
for observed in [[[20,10],[10,20]],[[10,10],[10,10]],[[15,20,25],[25,20,15]]]:
 r=st.chi2_contingency(observed,correction=False);methods.append(dict(kind='chiSquare',observed=observed,expected=dict(stat=float(r.statistic),df=int(r.dof),p=float(r.pvalue),expected=r.expected_freq.tolist())))
for x,y in [([1,2,3,4],[1,3,2,4]),([1,1,2,3,3],[4,2,3,1,1]),([1,2,3],[3,2,1])]:
 r=st.spearmanr(x,y);res=st.permutation_test((np.array(y),),lambda v:abs(st.spearmanr(x,v).statistic),permutation_type='pairings',alternative='greater',n_resamples=np.inf)
 methods.append(dict(kind='spearman',x=x,y=y,expected=dict(rho=float(r.statistic),p=float(res.pvalue))))
mx=np.arange(1,10,dtype=float)
my=np.array([1,8,3,6,5,4,7,2,9],dtype=float)
rx=st.rankdata(mx); ry=st.rankdata(my); rx-=rx.mean(); ry-=ry.mean()
den=math.sqrt(float(np.dot(rx,rx)*np.dot(ry,ry)))
perm=st.permutation_test((ry,),lambda values,axis=-1:abs(np.sum(values*rx,axis=axis))/den,permutation_type='pairings',alternative='greater',n_resamples=np.inf,batch=2000,vectorized=True)
permutation_reference=dict(x=mx.tolist(),y=my.tolist(),p=float(perm.pvalue),rho=float(st.spearmanr(mx,my).statistic),enumerations=math.factorial(9))
out=dict(provenance=dict(generator='scripts/statistics-reference.py',reference=f'SciPy {scipy.__version__}',numpy=np.__version__,date='2026-12-09',notes='Independent scientific implementation, two-sided tests; chi-square without Yates; absolute-rho labeled permutation enumeration; no original external dataset copied.'),probabilities=prob,methods=methods,permutationReference=permutation_reference)
Path('tests/fixtures/statistics-reference.json').write_text(json.dumps(out,indent=2,allow_nan=False)+'\n')
print(f'{len(prob)} distribution and {len(methods)} analysis reference cases from SciPy {scipy.__version__}')
