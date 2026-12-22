/**
 * Queue Services Container
 *
 * Группирует зависимости фасада для работы с очередями:
 * - QueueOperationsContainer (очереди, поля, права)
 * - ComponentService (queue components)
 *
 * Паттерн: Parameter Object для сокращения параметров конструктора Facade.
 */

import { injectable, inject } from 'inversify';
import { QueueOperationsContainer } from './queue-operations.container.js';
import { ComponentService } from '../component.service.js';

@injectable()
export class QueueServicesContainer {
  constructor(
    @inject(QueueOperationsContainer) readonly queue: QueueOperationsContainer,
    @inject(ComponentService) readonly component: ComponentService
  ) {}
}
