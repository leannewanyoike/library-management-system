import { GUARDS_METADATA } from '@nestjs/common/constants';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ROLES_KEY } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AdminBookingsController } from '../bookings/admin-bookings.controller';
import { AdminBorrowRequestsController } from './admin-borrow-requests.controller';
import { BorrowRequestsService } from './borrow-requests.service';
import { AdminWaitlistController } from '../waitlist/admin-waitlist.controller';

// The admin routes must stay locked to librarians. These tests fail if someone
// removes a guard or the @Roles('LIBRARIAN') tag from either admin controller.
describe.each([
  ['AdminBorrowRequestsController', AdminBorrowRequestsController],
  ['AdminBookingsController', AdminBookingsController],
  ['AdminWaitlistController', AdminWaitlistController],
])('%s', (_name, controller) => {
  it('runs JwtAuthGuard first, then RolesGuard', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, controller)).toEqual([
      JwtAuthGuard,
      RolesGuard,
    ]);
  });

  it('requires the LIBRARIAN role', () => {
    expect(Reflect.getMetadata(ROLES_KEY, controller)).toEqual(['LIBRARIAN']);
  });
});

describe('AdminBorrowRequestsController', () => {
  const service = { findAll: jest.fn(), updateStatus: jest.fn() };
  const controller = new AdminBorrowRequestsController(
    service as unknown as BorrowRequestsService,
  );

  it('lists requests, filtered by status', async () => {
    service.findAll.mockResolvedValue([{ id: 1, status: 'REQUESTED' }]);
    await expect(controller.findAll('REQUESTED')).resolves.toEqual([
      { id: 1, status: 'REQUESTED' },
    ]);
    expect(service.findAll).toHaveBeenCalledWith('REQUESTED');
  });

  it('passes status updates to the service, which calculates any fine', async () => {
    service.updateStatus.mockResolvedValue({
      id: 7,
      status: 'RETURNED',
      fineAmount: 30,
    });
    await expect(
      controller.update(7, { status: 'RETURNED' }),
    ).resolves.toMatchObject({ fineAmount: 30 });
    expect(service.updateStatus).toHaveBeenCalledWith(7, {
      status: 'RETURNED',
    });
  });
});
