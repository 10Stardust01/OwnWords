"""Build an offline, data-driven replay. No live communication or model calls."""
from repair import read,ROOT
import json
def demo():
    records=[]
    rows=read('reference.json')
    scores=read('scores.json')
    for k in ['24','0','5','22']:
        ctx,sig,draft=read('marked.json')[k]
        record=dict(index=k,context=ctx[-1],target=rows[int(k)]['target'],cue=rows[int(k)]['cue'],draft=draft.split(),
                    obs=scores['observations'][int(k)],signals=read('feedback.json')[k][1])
        for arm in ['fresh','masked','feedback','marked']:
            record[arm]=[p.split() for p in read(arm+'_pred.json')[k]]
        records.append(record)
    page=(ROOT/'template.html').read_text(encoding='utf8')
    (ROOT.parent/'demo.html').write_bytes(page.replace('/*DATA*/null',json.dumps(dict(records=records,summary=scores['summary'])).replace('<','\\u003c')).encode())
if __name__=='__main__': demo()
