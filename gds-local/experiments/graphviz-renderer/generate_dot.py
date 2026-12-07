#!/usr/bin/env python3
"""
Generate Graphviz DOT diagram from dm-data.json
"""
import json
import os
import sys

def generate_dot(data_path):
    with open(data_path) as f:
        data = json.load(f)

    comp_lookup = {c['id']: c for c in data['components']}

    def get_node_id(comp_id, container_id):
        c = comp_lookup.get(comp_id)
        if c and len(c.get('containers', [])) > 1:
            return f'{container_id}_{comp_id}'
        return comp_id

    lines = []
    lines.append('digraph Architecture {')
    lines.append('  rankdir=LR;')
    lines.append('  compound=true;')
    lines.append('  newrank=true;')
    lines.append('  nodesep=0.35;')
    lines.append('  ranksep=0.7;')
    lines.append('  splines=polyline;')
    lines.append('  pad="0.3,0.3";')
    lines.append('')
    lines.append('  // Global styling')
    lines.append('  graph [fontname="GDS Transport, Arial, sans-serif", fontsize=13];')
    lines.append('  node [fontname="GDS Transport, Arial, sans-serif", fontsize=11, margin="0.14,0.08"];')
    lines.append('  edge [fontname="GDS Transport, Arial, sans-serif", fontsize=9, color="#0b0c0c"];')
    lines.append('')

    # Actors
    lines.append('  // --- ACTORS ---')
    for a in data.get('actors', []):
        lbl = a['label']
        lines.append(f'  {a["id"]} [label="{lbl}", shape=box, style="rounded,filled", fillcolor="#fef7e5", color="#f47738", penwidth=2];')
    lines.append('')

    # External systems
    if data.get('external'):
        lines.append('  // --- EXTERNAL SYSTEMS ---')
        lines.append('  subgraph cluster_EXT {')
        lines.append('    label="External Systems";')
        lines.append('    style="filled,dashed";')
        lines.append('    fillcolor="#f8f8f8";')
        lines.append('    color="#b1b4b6";')
        lines.append('    penwidth=1;')
        lines.append('    margin=12;')
        for e in data['external']:
            lbl = e['label']
            lines.append(f'    {e["id"]} [label="{lbl}", shape=box, style=filled, fillcolor="#f3f2f1", color="#505a5f", penwidth=2];')
        lines.append('  }')
        lines.append('')

    # System boundary
    sys_name = data.get('meta', {}).get('system', 'System')
    lines.append('  // --- SYSTEM BOUNDARY ---')
    lines.append('  subgraph cluster_SYSTEM {')
    lines.append(f'    label="{sys_name} System";')
    lines.append('    style=solid;')
    lines.append('    color="#0b0c0c";')
    lines.append('    penwidth=2.5;')
    lines.append('    bgcolor="#ffffff";')
    lines.append('    margin=16;')
    lines.append('')

    # Containers
    for container in data.get('containers', []):
        cid = container['id']
        clabel = container['label']
        comp_ids = container.get('componentIds', [])

        lines.append(f'    // Container: {clabel}')
        lines.append(f'    subgraph cluster_{cid} {{')
        lines.append(f'      label="{clabel} [Container]";')
        lines.append('      style=solid;')
        lines.append('      color="#b1b4b6";')
        lines.append('      bgcolor="#fafafa";')
        lines.append('      penwidth=1.5;')
        lines.append('      margin=14;')
        lines.append('')

        # Group components by type
        groups = {'domain': [], 'process': [], 'reusable': []}
        for comp_id in comp_ids:
            comp = comp_lookup.get(comp_id)
            if not comp:
                continue
            ctype = comp.get('type', 'process')
            groups.setdefault(ctype, []).append((comp_id, comp))

        # Sub-bands definition (top = domain, middle = process, bottom = reusable)
        sub_bands = [
            ('domain', f'{cid}_DOMAIN', 'Domain capabilities', '#fef7e5', '#f47738', 'rounded,filled', 'Domain'),
            ('process', f'{cid}_PROC', 'Process', '#ffffff', '#0b0c0c', 'filled', 'Process'),
            ('reusable', f'{cid}_REUSE', 'Reusable capabilities', '#e6f3ec', '#00703c', 'rounded,filled', 'Reusable')
        ]

        for bkey, bid, blabel, bfill, bstroke, bstyle, btag in sub_bands:
            items = groups.get(bkey, [])
            if not items:
                continue
            lines.append(f'      subgraph cluster_{bid} {{')
            lines.append(f'        label="{blabel}";')
            lines.append('        style=dashed;')
            lines.append('        color="#d4d4d4";')
            lines.append('        bgcolor="#ffffff";')
            lines.append('        penwidth=1;')
            lines.append('        margin=10;')

            node_ids_in_band = []
            for comp_id, comp in items:
                nid = get_node_id(comp_id, cid)
                node_ids_in_band.append(nid)
                lbl = comp.get('label', comp_id).replace('"', '\\"')
                display_label = f'{lbl}\\n[{btag}]'
                lines.append(f'        {nid} [label="{display_label}", shape=box, style="{bstyle}", fillcolor="{bfill}", color="{bstroke}", penwidth=2];')

            # Chain invisible edges inside capability bands loosely so they don't stretch global ranks
            if bkey in ('domain', 'reusable') and len(node_ids_in_band) > 1:
                invis_chain = ' -> '.join(node_ids_in_band) + ' [style=invis, weight=1];'
                lines.append(f'        {invis_chain}')

            lines.append('      }')
            lines.append('')

        lines.append('    }')
        lines.append('')

    lines.append('  }')
    lines.append('')

    # Macro stage alignment so containers share columns/rows cleanly
    lines.append('  // --- MACRO CONTAINER ALIGNMENT ---')
    lines.append('  // Stage 2: CMS and CONSULT share the central column')
    lines.append('  { rank=same; cms_reg; consult_public; }')
    lines.append('  // Stage 3: PUBREC and ENFORCE share the right-hand column')
    lines.append('  { rank=same; pubrec_register; enforce_investigate; }')
    lines.append('')

    # Relationships
    lines.append('  // --- RELATIONSHIPS ---')
    for rel in data.get('relationships', []):
        rtype = rel.get('type')
        rlabel = rel.get('label', '')
        rorder = rel.get('processOrder')
        from_id = rel['from']
        to_id = rel['to']

        from_comp = comp_lookup.get(from_id)
        to_comp = comp_lookup.get(to_id)

        # Uses relationships: within shared container, non-constraining
        if rtype == 'uses':
            shared_c = None
            if from_comp and to_comp:
                for c in data['containers']:
                    c_ids = c.get('componentIds', [])
                    if from_id in c_ids and to_id in c_ids:
                        shared_c = c['id']
                        break
            if shared_c:
                u_from = get_node_id(from_id, shared_c)
                u_to = get_node_id(to_id, shared_c)
                is_domain_target = (to_comp.get('type') == 'domain')
                if is_domain_target:
                    lines.append(f'  {u_from}:n -> {u_to}:s [style=dashed, color="#505a5f", penwidth=1.2, constraint=false];')
                else:
                    lines.append(f'  {u_from}:s -> {u_to}:n [style=dashed, color="#505a5f", penwidth=1.2, constraint=false];')
            continue

        # Resolve node IDs for multi-container components
        def resolve_id(cid, comp):
            if not comp or len(comp.get('containers', [])) <= 1:
                return cid
            return f'{comp["containers"][0]}_{cid}'

        # For specific known cross-container flows:
        if from_id == 'rules_check' and to_id == 'cms_reg':
            f_nid = 'rules_check'
            t_nid = 'cms_reg'
        elif from_id == 'cms_determ' and to_id == 'pubrec_register':
            f_nid = 'cms_determ'
            t_nid = 'pubrec_register'
        elif from_id == 'cms_determ' and to_id == 'cms_conditions':
            f_nid = 'cms_determ'
            t_nid = 'cms_conditions'
        elif from_id == 'cms_conditions' and to_id == 'enforce_investigate':
            f_nid = 'cms_conditions'
            t_nid = 'enforce_investigate'
        elif from_id == 'gis':
            f_nid = 'CMS_gis'
            t_nid = to_id
        else:
            f_nid = resolve_id(from_id, from_comp)
            t_nid = resolve_id(to_id, to_comp)

        edge_attrs = []
        # External edges should not distort container positioning
        if rtype == 'external':
            edge_attrs.append('style=dashed')
            edge_attrs.append('penwidth=1.2')
            edge_attrs.append('color="#505a5f"')
            edge_attrs.append('constraint=false')
            if rlabel:
                edge_attrs.append(f'label="{rlabel}"')
        elif from_id == 'consult_statutory' and to_id == 'cms_assess':
            # Feedback from consult to CMS: soften constraint so it doesn't push CMS ranks
            edge_attrs.append('style=solid')
            edge_attrs.append('penwidth=1.6')
            edge_attrs.append('color="#0b0c0c"')
            edge_attrs.append('constraint=false')
            if rlabel:
                edge_attrs.append(f'label="{rlabel}"')
        elif rtype == 'primary':
            edge_attrs.append('style=solid')
            edge_attrs.append('penwidth=1.6')
            edge_attrs.append('color="#0b0c0c"')
            if rorder and rlabel:
                edge_attrs.append(f'label="{rorder}. {rlabel}"')
            elif rorder:
                edge_attrs.append(f'label="{rorder}"')
            elif rlabel:
                edge_attrs.append(f'label="{rlabel}"')
        elif rtype == 'data':
            edge_attrs.append('style=dashed')
            edge_attrs.append('penwidth=1.2')
            edge_attrs.append('color="#505a5f"')
            if rlabel:
                edge_attrs.append(f'label="{rlabel}"')

        attr_str = ', '.join(edge_attrs)
        lines.append(f'  {f_nid} -> {t_nid} [{attr_str}];')

    lines.append('}')
    return '\n'.join(lines)

if __name__ == '__main__':
    data_file = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dm-data.json')
    print(generate_dot(data_file))
