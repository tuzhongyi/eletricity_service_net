import {
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
} from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { Subscription } from 'rxjs';
import { BusinessHall } from 'src/app/models/business-hall.model';
import { BusinessHallRequestService } from 'src/app/network/request/business-hall/business-hall-request.service';
import { StoreService } from 'src/app/tools/service/store.service';

@Component({
  selector: 'howell-settings-service-business-hall',
  templateUrl: './settings-service-business-hall.component.html',
  styleUrls: ['./settings-service-business-hall.component.less'],
})
export class SettingsServiceBusinessHallComponent implements OnInit, OnDestroy {
  @Input('sync') input_sync?: EventEmitter<void>;

  @Output() confirm = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  constructor(
    private service: BusinessHallRequestService,
    private store: StoreService,
    private toastr: ToastrService,
  ) {}

  model = new BusinessHall();
  private subs = new Subscription();

  ngOnInit(): void {
    this.regist();
    this.load();
  }
  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  private regist() {
    if (this.input_sync) {
      this.subs.add(
        this.input_sync.subscribe(() => {
          this.sync();
        }),
      );
    }
  }
  private async load() {
    this.model = await this.store.hall.get();
    return this.model;
  }
  private async sync() {
    if (!this.model.Id) {
      this.toastr.error('未找到营业厅');
      return;
    }
    try {
      await this.service.syncCenterID(this.model.Id);
      this.toastr.success('同步成功');
      let data = await this.service.get(this.model.Id);
      this.model = data;
      this.store.hall.set(data);
    } catch (error) {
      this.toastr.error('同步失败');
    }
  }

  private get check() {
    if (!this.model.Name) {
      this.toastr.warning('请输入营业厅名称');
      return false;
    }
    return true;
  }

  on = {
    sync: () => {
      this.confirm.emit();
    },
    ok: () => {
      if (!this.check) return;
      let promise: Promise<BusinessHall>;
      if (this.model.Id) {
        promise = this.service.update(this.model);
      } else {
        promise = this.service.create(this.model);
      }
      promise
        .then((x) => {
          let hall = x ?? this.model;
          this.model = hall;
          this.store.hall.set(hall);
          this.toastr.success('操作成功');
          this.close.emit();
        })
        .catch(() => {
          this.toastr.error('操作失败');
        });
    },
    cancel: () => {
      this.close.emit();
    },
  };
}
