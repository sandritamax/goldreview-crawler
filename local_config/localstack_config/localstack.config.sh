#!/bin/bash
echo "########### Creating queues ###########"
awslocal sqs create-queue --queue-name CrawlerQueue --region eu-central-1 --endpoint http://127.0.0.1:4566
awslocal sqs create-queue --queue-name ParserQueue --region eu-central-1 --endpoint http://127.0.0.1:4566