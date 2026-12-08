import { EventEmitter, Injectable } from '@angular/core';
import { Subscription, interval } from 'rxjs';
import { BusinessHall } from 'src/app/models/business-hall.model';
import { Page } from 'src/app/models/page.model';
import { BusinessHallRequestService } from 'src/app/network/request/business-hall/business-hall-request.service';
import { ConfigRequestService } from 'src/app/network/request/config/config.service';

@Injectable({
  providedIn: 'root',
})
export class StoreService {
  constructor(
    private service: BusinessHallRequestService,
    config: ConfigRequestService,
  ) {
    this.hall = new BusinessHallStore(service);
    config.get().then((x) => {
      this.passenger = x.passenger ?? false; // 默认开启客流统计
      this.people = x.people ?? false; // 默认开启人流统计
      this.realtime = x.realtime ?? false; // 默认不开启实时统计
    });
  }
  hall: BusinessHallStore;

  passenger = false;
  people = false;
  realtime = false;

  interval = new EventEmitter();
  private subscription?: Subscription;
  runInterval() {
    this.subscription = interval(1000 * 60).subscribe(() => {
      this.interval.emit();
    });
  }
  stopInterval() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  clear() {
    this.hall.clear();
    this.stopInterval();
    this.interval.unsubscribe();
    this.interval = new EventEmitter();
  }

  get isFullScreen() {
    return document.fullscreenElement && document.fullscreenElement !== null;
  }
}

class BusinessHallStore {
  constructor(private service: BusinessHallRequestService) {}
  private hall?: BusinessHall;
  change = new EventEmitter<BusinessHall>();

  async get() {
    if (!this.hall) {
      let list = await this.service.list().catch(() => {
        let hall = new BusinessHall();
        hall.Id = '';
        hall.Name = '某某AI营业厅';
        return {
          Page: new Page(),
          Data: [hall],
        };
      });
      this.hall = list.Data[0];
    }
    return this.hall;
  }
  set(hall: BusinessHall) {
    this.hall = hall;
    this.change.emit(hall);
  }

  clear() {
    this.hall = undefined;
  }
}
