import './Node.css'
import { Handle, Position } from 'reactflow';

function Node({ data }) {
    const nodeClass = data.isLeader ? 'graph-node leader' : 'graph-node';

    return (
        <div 
            className={nodeClass}
            title={data.label}
        >
            <Handle className='node-handle'
                type="source"
                position={Position.Bottom}
            />
            <Handle className='node-handle'
                type="target"
                position={Position.Top}
            />
        </div>
    );
}

export default Node;