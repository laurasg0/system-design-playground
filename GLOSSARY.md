# System Design Playground

Vocabulario del producto: una herramienta web didáctica para construir arquitecturas visuales y experimentar con su comportamiento bajo carga.

## Language

### Experiencias

**Escenario guiado**:
Una experiencia con topología fija, parámetros editables, un objetivo de aprendizaje, una hipótesis y preguntas de reflexión.
_Avoid_: Tutorial, guided tour

**Sandbox libre**:
El modo en que la persona construye y modifica la topología por sí misma. Es parte permanente de la visión del producto y llega en una fase posterior al escenario guiado.
_Avoid_: Editor libre, playground abierto

### Simulación

**Motor de simulación**:
El componente que ejecuta el modelo y produce eventos y métricas, independiente de la interfaz, del DOM, de las animaciones y del reloj real.
_Avoid_: Simulador, engine

**Ejecución**:
Una corrida concreta del motor con parámetros, semilla y horizonte fijos, que produce un registro de eventos y unas métricas.
_Avoid_: Run, corrida

**Estado de la ejecución**:
Si una ejecución terminó por alcanzar su horizonte (completada), fue detenida por un límite técnico (interrumpida) o la canceló la persona (cancelada). Una ejecución interrumpida nunca se presenta como completada.
_Avoid_: Éxito, finished

**Evento**:
Un cambio de estado del modelo en un instante simulado (llegada, inicio o fin de servicio, rechazo), registrado en el registro de eventos.
_Avoid_: Log entry, acción

**Reproducción**:
La presentación temporal del registro de eventos de una ejecución, con pausa, velocidad y búsqueda, que no altera la ejecución ni sus métricas.
_Avoid_: Animación, replay

**Semilla**:
El valor que determina la secuencia pseudoaleatoria de una ejecución. Misma semilla y mismos parámetros producen los mismos resultados; con parámetros distintos no garantiza las mismas muestras.
_Avoid_: Seed, random state

**Registro de eventos**:
La secuencia de eventos producida por una ejecución del motor; es la fuente de verdad de la visualización.
_Avoid_: Log, event log

**Petición**:
La unidad de trabajo que atraviesa la arquitectura, con un ciclo de vida trazable desde su generación hasta su finalización.
_Avoid_: Request, transacción, job

**Nodo de recurso**:
Un componente del modelo con cola limitada, C servidores concurrentes y un tiempo de servicio.
_Avoid_: Componente, servicio

**Servidor concurrente**:
Una unidad abstracta de procesamiento dentro de un nodo de recurso; no representa necesariamente un servidor físico, máquina virtual o contenedor.
_Avoid_: Worker, hilo, réplica

**Cola**:
El conjunto de peticiones que esperan una unidad de procesamiento libre en un nodo.
_Avoid_: Buffer, backlog

**Capacidad del nodo (K)**:
El número máximo de peticiones que un nodo admite a la vez, contando tanto las que se están procesando como las que esperan en cola. Con C servidores, la espera máxima es K − C.
_Avoid_: Límite de cola, buffer size

**Petición completada**:
La petición que terminó su procesamiento en el último nodo de la ruta y alcanzó su estado terminal global.
_Avoid_: Éxito, finished request

**Petición rechazada**:
La petición que no fue admitida en un nodo por falta de capacidad. No se reintenta automáticamente, y una petición ya admitida nunca se descarta ni se reordena.
_Avoid_: Fallida, dropped request

**Petición pendiente**:
La petición generada que al finalizar la ejecución aún no alcanzó un estado terminal, por estar en cola o en procesamiento.
_Avoid_: En vuelo, in-flight request

### Métricas

**Demanda**:
La tasa de peticiones que llegan al sistema por unidad de tiempo.
_Avoid_: Carga, arrival rate

**Carga ofrecida**:
La demanda expresada como tiempo de servicio por unidad de tiempo; por nodo, demanda × tiempo medio de servicio, comparable con su concurrencia. La relación carga ofrecida / concurrencia es la utilización ofrecida, distinta de la utilización medida.
_Avoid_: Tráfico, load

**Latencia extremo a extremo**:
El tiempo entre la generación de una petición y su finalización global, incluidas todas las esperas y servicios de su ruta.
_Avoid_: Response time, duración

**Tiempo de espera extremo a extremo**:
La suma de los tiempos en cola de una petición a lo largo de su ruta, sin contar los servicios.
_Avoid_: Waiting time

**Tasa de rechazo**:
La proporción de peticiones rechazadas respecto de las generadas.
_Avoid_: Loss rate, error rate

**Capacidad teórica**:
El throughput máximo que un nodo puede sostener, derivado de su concurrencia y su tiempo medio de servicio. La del sistema es el mínimo de los nodos de la ruta bajo los supuestos del escenario; no es el throughput observado.
_Avoid_: Capacidad, límite

**Throughput observado**:
La tasa de peticiones completadas por unidad de tiempo medida por el motor en una ejecución concreta.
_Avoid_: Rendimiento, RPS

**Utilización**:
La fracción de tiempo en que los servidores de un nodo están efectivamente ocupados.
_Avoid_: Ocupación, load factor

**Cuello de botella**:
El nodo que limita el throughput del sistema en una configuración dada, aunque otros nodos tengan capacidad disponible.
_Avoid_: Bottleneck, límite de la ruta
