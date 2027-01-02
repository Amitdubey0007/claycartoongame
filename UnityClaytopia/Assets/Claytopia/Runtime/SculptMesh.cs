using System.Collections.Generic;
using UnityEngine;

namespace Claytopia
{
    // Original low-amplitude, hand-rolled forms. Shared geometry avoids per-object mesh allocations.
    public static class SculptMesh
    {
        static readonly Mesh[] lumps = new Mesh[4];
        static Mesh rounded;
        public static Mesh Lump(int variant)
        {
            variant=Mathf.Abs(variant%4);
            if(lumps[variant]!=null)return lumps[variant];
            const int slices=24,rings=14;
            var verts=new List<Vector3>();
            var uv=new List<Vector2>();
            var normals=new List<Vector3>();
            var tris=new List<int>();
            for(int y=0;y<=rings;y++)
            {
                float v=y/(float)rings, polar=v*Mathf.PI;
                for(int x=0;x<=slices;x++)
                {
                    float u=x/(float)slices,a=u*Mathf.PI*2;
                    Vector3 n=new Vector3(Mathf.Sin(polar)*Mathf.Cos(a),Mathf.Cos(polar),Mathf.Sin(polar)*Mathf.Sin(a));
                    float p=variant*1.37f;
                    float wobble=.018f*Mathf.Sin(n.x*8+n.y*5+p)+.026f*Mathf.Sin(n.z*5-n.y*4+p);
                    wobble+=.018f*Mathf.PerlinNoise(n.x*4+p+6,n.z*4+n.y*2+7);
                    verts.Add(n*(.49f+wobble));normals.Add(n);uv.Add(new Vector2(u,1-v));
                    if(x<slices&&y<rings)
                    {
                        int i=y*(slices+1)+x;
                        tris.Add(i);tris.Add(i+1);tris.Add(i+slices+1);
                        tris.Add(i+1);tris.Add(i+slices+2);tris.Add(i+slices+1);
                    }
                }
            }
            // The parameterization uses outward-facing triangles.
            var m=new Mesh{name="Hand rolled clay "+variant};m.SetVertices(verts);m.SetUVs(0,uv);m.SetTriangles(tris,0);
            m.SetNormals(normals);m.RecalculateTangents();m.RecalculateBounds();
            return lumps[variant]=m;
        }
        public static Mesh RoundedBox()
        {
            if(rounded!=null)return rounded;
            const int n=8;const float radius=.12f, inner=.5f-radius;
            var verts=new List<Vector3>();var norms=new List<Vector3>();var uv=new List<Vector2>();var tris=new List<int>();
            Vector3[] axes={Vector3.forward,Vector3.back,Vector3.up,Vector3.down,Vector3.right,Vector3.left};
            foreach(var axis in axes)
            {
                Vector3 h=Mathf.Abs(axis.y)>.5f?Vector3.right:Vector3.Cross(Vector3.up,axis).normalized;
                Vector3 v=Vector3.Cross(axis,h);
                int start=verts.Count;
                for(int y=0;y<=n;y++)for(int x=0;x<=n;x++)
                {
                    float u=x/(float)n,w=y/(float)n;
                    Vector3 p=axis*.5f+h*(u-.5f)+v*(w-.5f);
                    Vector3 core=new Vector3(Mathf.Clamp(p.x,-inner,inner),Mathf.Clamp(p.y,-inner,inner),Mathf.Clamp(p.z,-inner,inner));
                    Vector3 normal=(p-core).normalized;
                    verts.Add(core+normal*radius);norms.Add(normal);uv.Add(new Vector2(u,w));
                    if(x<n&&y<n){int i=start+y*(n+1)+x;tris.Add(i);tris.Add(i+1);tris.Add(i+n+1);tris.Add(i+1);tris.Add(i+n+2);tris.Add(i+n+1);}
                }
            }
            rounded=new Mesh{name="Rolled rounded clay slab"};rounded.SetVertices(verts);rounded.SetNormals(norms);rounded.SetUVs(0,uv);rounded.SetTriangles(tris,0);rounded.RecalculateTangents();rounded.RecalculateBounds();return rounded;
        }
    }
}
