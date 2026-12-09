import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
@Controller() export class TasksController {
 constructor(private readonly service:TasksService){}
 @Post('offers/:offerId/tasks') @UseGuards(AuthGuard('jwt')) create(@Req() req:any,@Param('offerId') offerId:string,@Body() dto:CreateTaskDto){return this.service.create(req.user.id,offerId,dto);}
 @Get('offers/:offerId/tasks') list(@Param('offerId') id:string){return this.service.list(id);}
 @Get('tasks/:taskId') get(@Param('taskId') id:string){return this.service.get(id);}
 @Patch('tasks/:taskId') @UseGuards(AuthGuard('jwt')) update(@Req() req:any,@Param('taskId') id:string,@Body() dto:UpdateTaskDto){return this.service.update(req.user.id,id,dto);}
 @Delete('tasks/:taskId') @UseGuards(AuthGuard('jwt')) remove(@Req() req:any,@Param('taskId') id:string){return this.service.remove(req.user.id,id);}
}
