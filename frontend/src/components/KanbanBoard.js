import React, { useState, useEffect } from 'react';
import { Container, Alert, Spinner, Button } from 'react-bootstrap';
import { useParams, Link } from 'react-router-dom';
import './KanbanBoard.css';

// Hardcoded stages matching the backend seed for demonstration purposes
const STAGES = [
    { id: 1, name: 'Initial Screening' },
    { id: 2, name: 'Technical Interview' },
    { id: 3, name: 'Manager Interview' }
];

const KanbanBoard = () => {
    const { id: positionId } = useParams();
    const [candidates, setCandidates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);
    
    // Drag & Drop state
    const [draggedItem, setDraggedItem] = useState(null);
    const [dragOverColumn, setDragOverColumn] = useState(null);

    useEffect(() => {
        fetchCandidates();
    }, [positionId]);

    const fetchCandidates = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await fetch(`http://localhost:3010/positions/${positionId}/candidates`);
            if (!res.ok) {
                if (res.status === 404) throw new Error('Posición no encontrada');
                throw new Error('Error al obtener candidatos');
            }
            const data = await res.json();
            setCandidates(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleMoveStage = async (applicationId, newStepId) => {
        setIsUpdating(true);
        try {
            // Optimistic UI update
            setCandidates(prev => prev.map(c => 
                c.applicationId === applicationId 
                    ? { ...c, currentInterviewStep: newStepId }
                    : c
            ));

            const res = await fetch(`http://localhost:3010/candidates/${applicationId}/stage`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    applicationId: applicationId,
                    currentInterviewStep: parseInt(newStepId)
                })
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || 'Error al cambiar de etapa');
            }
        } catch (err) {
            alert(err.message);
            // Revert optimistic update by fetching fresh data
            await fetchCandidates();
        } finally {
            setIsUpdating(false);
        }
    };

    // --- Drag & Drop Handlers ---
    const onDragStart = (e, candidate) => {
        setDraggedItem(candidate);
        // Required for Firefox
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', candidate.applicationId);
        // Small timeout to allow the dragged visual to render before applying dragging class to original
        setTimeout(() => {
            e.target.classList.add('kanban-card-dragging');
        }, 0);
    };

    const onDragEnd = (e) => {
        e.target.classList.remove('kanban-card-dragging');
        setDraggedItem(null);
        setDragOverColumn(null);
    };

    const onDragOver = (e, stageId) => {
        e.preventDefault(); // Necessary to allow dropping
        if (draggedItem && draggedItem.currentInterviewStep !== stageId) {
            setDragOverColumn(stageId);
        }
    };

    const onDragLeave = (e) => {
        setDragOverColumn(null);
    };

    const onDrop = (e, stageId) => {
        e.preventDefault();
        setDragOverColumn(null);
        if (draggedItem && draggedItem.currentInterviewStep !== stageId) {
            handleMoveStage(draggedItem.applicationId, stageId);
        }
        setDraggedItem(null);
    };

    if (loading) return (
        <div className="loader-container">
            <Spinner animation="grow" variant="primary" />
            <p className="loader-text">Cargando tablero mágico...</p>
        </div>
    );

    if (error) return (
        <Container className="mt-5">
            <Alert variant="danger" className="shadow-sm border-0">{error}</Alert>
            <Link to="/"><Button variant="secondary" className="px-4 rounded-pill">← Volver al Dashboard</Button></Link>
        </Container>
    );

    return (
        <div className="kanban-board-container">
            <div className="kanban-header">
                <div>
                    <h1 className="kanban-title">Position #{positionId} Pipeline</h1>
                    <p className="text-muted mb-0">Arrastra y suelta a los candidatos para avanzar en el proceso.</p>
                </div>
                <Link to="/">
                    <Button variant="outline-primary" className="rounded-pill px-4 fw-bold shadow-sm">
                        ← Dashboard
                    </Button>
                </Link>
            </div>
            
            {isUpdating && (
                <Alert variant="info" className="py-2 border-0 shadow-sm" style={{ display: 'inline-block' }}>
                    <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" className="me-2"/>
                    Actualizando sistema...
                </Alert>
            )}

            <div className="kanban-scroll-area">
                {STAGES.map(stage => {
                    const columnCandidates = candidates.filter(c => c.currentInterviewStep === stage.id);
                    const isOver = dragOverColumn === stage.id;

                    return (
                        <div 
                            key={stage.id} 
                            className="kanban-column-wrapper"
                            onDragOver={(e) => onDragOver(e, stage.id)}
                            onDragLeave={onDragLeave}
                            onDrop={(e) => onDrop(e, stage.id)}
                        >
                            <div className={`kanban-column ${isOver ? 'kanban-column-over' : ''}`}>
                                <div className="kanban-column-header">
                                    <span>{stage.name}</span>
                                    <span className="kanban-badge">{columnCandidates.length}</span>
                                </div>
                                
                                <div className="kanban-cards-container">
                                    {columnCandidates.map(candidate => {
                                        const score = candidate.averageScore;
                                        const scoreClass = score >= 4 ? 'high-score' : (score < 3 && score !== null ? 'low-score' : '');
                                        
                                        return (
                                            <div 
                                                key={candidate.applicationId} 
                                                className="kanban-card"
                                                draggable={!isUpdating}
                                                onDragStart={(e) => onDragStart(e, candidate)}
                                                onDragEnd={onDragEnd}
                                            >
                                                <div className="card-title">{candidate.fullName}</div>
                                                <div className="d-flex align-items-center justify-content-between mt-3">
                                                    <span className={`card-score-badge ${scoreClass}`}>
                                                        {score !== null ? `★ ${score.toFixed(1)}/5` : 'Sin puntaje'}
                                                    </span>
                                                    <span className="text-muted" style={{fontSize: '0.7rem'}}>
                                                        ID: #{candidate.applicationId}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {columnCandidates.length === 0 && (
                                        <div className="text-center text-muted mt-4" style={{fontSize: '0.85rem', border: '2px dashed #e5e7eb', padding: '1rem', borderRadius: '8px'}}>
                                            {isOver ? "Suelta aquí" : "Sin candidatos"}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default KanbanBoard;

