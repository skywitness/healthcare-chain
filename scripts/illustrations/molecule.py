"""Flat, outlined space-filling pictures from real atomic coordinates (RCSB PDB, CC0).

Needs numpy and Pillow. Example:
    from molecule import pdb, align, render
    P, C, E = pdb("5DK3.pdb"); render(align(P), C, E, lambda chain: (177, 82, 207), 60).save("antibody.png")
pdb(..., biomt=True) builds the whole assembly, for example a virus shell. ppn is pixels per nanometre, so pictures
rendered with the same ppn are at the same scale.
"""
import numpy as np, sys
from PIL import Image
R={'C':1.7,'N':1.55,'O':1.52,'S':1.8,'P':1.8,'H':1.1}
def pdb(f,chains=None,het=False,biomt=False):
    P=[];C=[];E=[];M={}
    for l in open(f):
        if l.startswith('REMARK 350   BIOMT'): n=int(l[19:23]); M.setdefault(n,[]).append([float(x) for x in l[23:].split()[:4]])
        if l.startswith('ENDMDL'): break
        lig=het and l.startswith('HETATM') and l[17:20].strip() in het
        if l.startswith('ATOM') or lig:
            if chains and l[21] not in chains: continue
            e=l[76:78].strip() or l[12:16].strip()[0]
            if e=='H': continue
            P.append([float(l[30:38]),float(l[38:46]),float(l[46:54])]); C.append(l[17:20].strip() if lig else l[21]); E.append(e)
    P=np.array(P); C=np.array(C); E=np.array(E)
    if biomt and M:
        Q=[];K=[]
        for n,m in sorted(M.items()):
            m=np.array(m[:3]); Q.append(P@m[:,:3].T+m[:,3]); K.append(np.full(len(P),n))
        return np.concatenate(Q),np.concatenate(K).astype(str),np.tile(E,len(M))
    return P,C,E
def cif(f,chains=None,het=False,biomt=False):
    """mmCIF atom table; chains are author chain ids (auth_asym_id). Assembly operations are read for biomt."""
    P=[];C=[];E=[];K=None;keys=[];inloop=False;ops=[];ok=[]
    for l in open(f):
        if l.startswith('_atom_site.'): keys.append(l.strip().split('.')[1]); inloop=True; continue
        if inloop and l[:4] in('ATOM','HETA'):
            if K is None: K={k:i for i,k in enumerate(keys)}
            v=l.split()
            lig=v[0]=='HETATM'
            if lig and (not het or v[K['label_comp_id']] not in het): continue
            if v[K['pdbx_PDB_model_num']]!='1' or v[K['type_symbol']]=='H': continue
            c=v[K['auth_asym_id']]
            if chains and c not in chains: continue
            P.append([float(v[K[k]]) for k in('Cartn_x','Cartn_y','Cartn_z')]); C.append(v[K['label_comp_id']] if lig else c); E.append(v[K['type_symbol']].capitalize())
        elif inloop and P and l[0] in '#_l': inloop=False
        if l.startswith('_pdbx_struct_oper_list.'): ok.append(l.split()[0].split('.')[1]); continue
        if ok and not l.startswith(('_','#','loop_')) and len(l.split())>=len(ok): ops.append(dict(zip(ok,l.split()[:2]+l.split()[-(len(ok)-2):])))
        elif ok and l.startswith('#'): ok=[]
    P=np.array(P);C=np.array(C);E=np.array(E)
    if biomt and len(ops)>1:
        Q=[];N=[]
        for n,o in enumerate(ops):
            m=np.array([[float(o[f'matrix[{i}][{j}]']) for j in(1,2,3)] for i in(1,2,3)]); t=np.array([float(o[f'vector[{i}]']) for i in(1,2,3)])
            Q.append(P@m.T+t); N.append(np.full(len(P),n+1))
        return np.concatenate(Q),np.concatenate(N).astype(str),np.tile(E,len(ops))
    return P,C,E
def sdf(f):
    L=open(f).read().split('\n'); n=int(L[3][:3]); A=[l.split() for l in L[4:4+n]]; A=[a for a in A if a[3]!='H']
    return np.array([[float(x) for x in a[:3]] for a in A]),np.array(['A']*len(A)),np.array([a[3] for a in A])
def align(P):
    P=P-P.mean(0); u,s,v=np.linalg.svd(P[::max(1,len(P)//4000)],full_matrices=False); return P@v.T
def rot(P,ax=0,ay=0,az=0):
    a,b,c=np.radians([ax,ay,az]); X=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]); Y=np.array([[np.cos(b),0,np.sin(b)],[0,1,0],[-np.sin(b),0,np.cos(b)]]); Z=np.array([[np.cos(c),-np.sin(c),0],[np.sin(c),np.cos(c),0],[0,0,1]]); return P@(Z@Y@X).T
def render(P,C,E,color,ppn,ss=3,grow=1.0,outline=(47,26,69),edge=0.55,inner=4.0):
    """ppn = pixels per nanometre in the finished picture"""
    s=ppn*ss/10.; r=np.array([R.get(e,1.7) for e in E])*grow; pad=6*ss
    lo=(P[:,:2]-r[:,None]).min(0); hi=(P[:,:2]+r[:,None]).max(0); W,H=[int(np.ceil(v*s))+2*pad for v in hi-lo]
    Z=np.full((H,W),-1e9,np.float32); I=np.full((H,W),-1,np.int32)
    ids={c:i for i,c in enumerate(dict.fromkeys(C))}; ci=np.array([ids[c] for c in C])
    X=(P[:,0]-lo[0])*s+pad; Y=H-((P[:,1]-lo[1])*s+pad); z=P[:,2]
    for i in np.argsort(z):
        q=r[i]*s; x0,x1,y0,y1=int(X[i]-q),int(X[i]+q)+2,int(Y[i]-q),int(Y[i]+q)+2
        yy,xx=np.mgrid[y0:y1,x0:x1]; d=q*q-(xx-X[i])**2-(yy-Y[i])**2; m=d>0
        h=z[i]+np.sqrt(np.where(m,d,0))/s; Zs=Z[y0:y1,x0:x1]; k=m&(h>Zs); Zs[k]=h[k]; I[y0:y1,x0:x1][k]=ci[i]
    on=I>=0; pal=np.array([color(c) for c in ids],np.float32); img=np.zeros((H,W,4),np.float32); img[on,:3]=pal[I[on]]; img[on,3]=255
    zr=(Z-Z[on].min())/max(1e-6,np.ptp(Z[on])); img[on,:3]*=(0.70+0.34*zr[on])[:,None]          # deeper = darker
    e=np.zeros((H,W),np.float32); st=max(1,ss//2)
    for a,b in((1,0),(0,1),(1,1),(1,-1)):
        Zn=np.roll(np.roll(Z,-a*st,1),-b*st,0); In=np.roll(np.roll(I,-a*st,1),-b*st,0)
        jump=np.abs(np.clip(Z,-1e4,1e4)-np.clip(Zn,-1e4,1e4)); e=np.maximum(e,np.where((I!=In)&((I<0)|(In<0)),1.,0)); e=np.maximum(e,np.where((I!=In)&(I>=0)&(In>=0),.85,0)); e=np.maximum(e,np.where((I>=0)&(In>=0),np.clip((jump-inner)/(inner*2.5),0,edge),0))
    o=np.array(outline,np.float32); a=e[...,None]; img[...,:3]=img[...,:3]*(1-a)+o*a; img[...,3]=np.maximum(img[...,3],e*255)
    im=Image.fromarray(np.clip(img,0,255).astype(np.uint8),'RGBA'); return im.resize((W//ss,H//ss),Image.LANCZOS)
