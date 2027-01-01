"""Character proportions in bind space, in metres. All actors use the same contact plane."""
# torso width, shoulder span, leg spacing, limb girth, skull width, depth, feature bone
profiles = {
    'pip':    (1.,1.,1.,1.,1.,1.,'Tuft'),
    'mage':   (.87,.94,.91,.87,.98,.97,'Braid'),
    'ninja':  (.91,.96,.99,.91,.94,.94,'Knot'),
    'robot':  (1.04,1.12,1.12,1.05,1.06,1.03,'Receiver'),
    'dragon': (1.06,1.09,1.05,1.07,1.04,1.08,'Tail'),
    'titan':  (1.19,1.22,1.24,1.23,1.12,1.16,'StoneCrest'),
}
width,span,stance,girth,skull,depth,feature=profiles[actor]

def reshape(point,joint):
    x,y,z=point
    if joint.startswith(('Thigh','Shin','Foot','Arm','Forearm','Hand')):
        leg=joint.startswith(('Thigh','Shin','Foot'))
        offset=(-1 if joint.endswith('L') else 1)*(.185 if leg else .415)
        x=offset*(stance if leg else span)+(x-offset)*girth
        z*=girth
        if leg:
            y+= (stance-1)*.12*sin(pi*max(0,min(1,y/.44)))
        else:
            y-= (span-1)*(.93-y)*.45
    elif joint=='Spine':
        x*=width*(1+(.75-y)*(.46 if actor=='mage' else -.24 if actor=='titan' else 0))
        z*=depth
    elif joint=='Head':
        # Keep eyes, lips and front of face aligned with the expression controls.
        x*=1+(skull-1)*min(1,abs(x)*2.5)
        if z<0:z*=depth
        if actor=='robot':
            x*=1+.12*min(1,abs(y-1.4)*4)
        if actor=='dragon' and 1.22<y<1.36 and z>.39:
            z+=.048*min(1,(z-.39)*10)*sin(pi*(y-1.22)/.14)
    return x,y,z
