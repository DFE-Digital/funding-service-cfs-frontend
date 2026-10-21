import "../../styles/OrganisationChart.scss";

import React, { forwardRef, useEffect, useRef, useState } from "react";

import { clearSelectedNodeInfo, sendSelectedNodeInfo } from "../../services/templateBuilderService";
import {
  Calculation,
  FundingLine,
  FundingLineDictionaryEntry,
  FundingLineOrCalculation,
  FundingLineOrCalculationSelectedItem,
} from "../../types/TemplateBuilderDefinitions";
import OrganisationChartNode from "./OrganisationChartNode";

interface OrganisationChartProps {
  datasource: Array<FundingLineDictionaryEntry>;
  pan: boolean;
  zoom: boolean;
  zoomOutLimit?: number;
  zoomInLimit?: number;
  containerClass?: string;
  chartClass?: string;
  NodeTemplate: any;
  draggable: boolean;
  collapsible: boolean;
  multipleSelect: boolean;
  isEditMode: boolean;
  onClickNode: (node: FundingLineOrCalculationSelectedItem) => void;
  onClickChart?: () => void;
  onClickAdd?: (id: string, newChild: FundingLine | Calculation) => Promise<void>;
  changeHierarchy?: (
    draggedItemData: FundingLineOrCalculation,
    draggedItemDsKey: number,
    dropTargetId: string,
    dropTargetDsKey: number
  ) => Promise<void>;
  cloneNode?: (
    draggedItemData: FundingLineOrCalculation,
    draggedItemDsKey: number,
    dropTargetId: string,
    dropTargetDsKey: number
  ) => Promise<void>;
  openSideBar: (open: boolean) => void;
  nextId?: number;
  addNodeToRefs?: (id: string, ref: React.MutableRefObject<any>) => void;
  focusNodeId?: string | undefined;
  itemRefs?: React.MutableRefObject<{}> | undefined;
  chartScale?: number;
  targetScale?: number;
}

const defaultProps = {
  pan: false,
  zoom: false,
  zoomOutLimit: 0.05,
  zoomInLimit: 1,
  containerClass: "",
  chartClass: "",
  draggable: false,
  collapsible: true,
  multipleSelect: false,
};

const OrganisationChart = forwardRef<HTMLDivElement, OrganisationChartProps>(
  (
    {
      datasource,
      pan,
      zoom,
      zoomOutLimit,
      zoomInLimit,
      containerClass,
      chartClass,
      NodeTemplate,
      draggable,
      collapsible,
      multipleSelect,
      onClickNode,
      onClickChart,
      onClickAdd,
      changeHierarchy,
      isEditMode,
      cloneNode,
      openSideBar,
      nextId,
      addNodeToRefs,
      focusNodeId,
      itemRefs,
      chartScale,
      targetScale,
    },
    orgChartRef
  ) => {
    const container = useRef<HTMLDivElement>(null);
    const chart: React.RefObject<HTMLDivElement> = orgChartRef as React.RefObject<HTMLDivElement>;

    const [startX, setStartX] = useState(0);
    const [startY, setStartY] = useState(0);
    const [transform, setTransform] = useState("");
    const [panning, setPanning] = useState(false);
    const [cursor, setCursor] = useState("grab");
const minZoom = zoomOutLimit ?? 0.05;
const maxZoom = zoomInLimit ?? 1;
useEffect(() => {
  if (!itemRefs?.current || focusNodeId === undefined) return;

  if (focusNodeId.length === 0) {
    clearSelectedNodeInfo();
    return;
  }

  sendSelectedNodeInfo(focusNodeId);

  requestAnimationFrame(() => {
    const nodeElement = (itemRefs.current as any)[focusNodeId]?.current;
    const containerElement = container.current;

    if (!nodeElement || !containerElement) return;

    const nodeRect = nodeElement.getBoundingClientRect();
    const containerRect = containerElement.getBoundingClientRect();

    const nodeCenterX = nodeRect.left + nodeRect.width / 2;
    const nodeCenterY = nodeRect.top + nodeRect.height / 2;

    const containerCenterX = containerRect.left + containerRect.width / 2;
    const containerCenterY = containerRect.top + containerRect.height / 2;

    containerElement.scrollTo({
      left: containerElement.scrollLeft + nodeCenterX - containerCenterX,
      top: containerElement.scrollTop + nodeCenterY - containerCenterY,
      behavior: "smooth",
    });
  });
}, [focusNodeId]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
      if (!chartScale) return;
      const newScale: number = chartScale < 0 ? 0.9 : 1.05;
      updateChartScale(newScale);
    }, [chartScale]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
      
if (!targetScale) return;

if (targetScale > maxZoom) {
  targetScale = maxZoom;
}

if (targetScale < minZoom) {
  targetScale = minZoom;
}
      let matrix: Array<any> = [];
      if (transform === "") {
        setTransform("matrix(" + targetScale + ", 0, 0, " + targetScale + ", 0, 0)");
      } else {
        matrix = transform.split(",");
        if (transform.indexOf("3d") === -1) {
          matrix[0] = "matrix(" + targetScale;
          matrix[3] = targetScale;
          matrix[4] = 0;
          matrix[5] = 0;
          setTransform(matrix.join(","));
        } else {
          matrix[0] = "matrix3d(" + targetScale;
          matrix[5] = targetScale;
          matrix[12] = 0;
          matrix[13] = 0;
          setTransform(matrix.join(","));
        }
      }
    }, [targetScale]); // eslint-disable-line react-hooks/exhaustive-deps

    const attachRel = (data: FundingLineOrCalculation, flags: string) => {
      data.relationship = flags + (data.children && data.children.length > 0 ? 1 : 0);
      if (data.children) {
        data.children.forEach(function (item: FundingLineOrCalculation) {
          attachRel(item, "1" + (data.children && data.children.length > 1 ? 1 : 0));
        });
      }
      return data;
    };

    const clickChartHandler = (event: any) => {
      if (!event.target.closest(".oc-node")) {
        if (onClickChart) {
          onClickChart();
        }
        clearSelectedNodeInfo();
      }
    };

    const panEndHandler = () => {
      setPanning(false);
      setCursor("grab");
    };

    const panHandler = (e: any) => {
      let newX = 0;
      let newY = 0;
      if (!e.targetTouches) {
        // pan on desktop
        newX = e.pageX - startX;
        newY = e.pageY - startY;
      } else if (e.targetTouches.length === 1) {
        // pan on mobile device
        newX = e.targetTouches[0].pageX - startX;
        newY = e.targetTouches[0].pageY - startY;
      } else if (e.targetTouches.length > 1) {
        return;
      }
      if (transform === "") {
        if (transform.indexOf("3d") === -1) {
          setTransform("matrix(1,0,0,1," + newX + "," + newY + ")");
        } else {
          setTransform("matrix3d(1,0,0,0,0,1,0,0,0,0,1,0," + newX + ", " + newY + ",0,1)");
        }
      } else {
        const matrix = transform.split(",");
        if (transform.indexOf("3d") === -1) {
          matrix[4] = newX.toString();
          matrix[5] = newY + ")";
        } else {
          matrix[12] = newX.toString();
          matrix[13] = newY.toString();
        }
        setTransform(matrix.join(","));
      }
    };

    const panStartHandler = (e: any) => {
      if (e.target.closest(".oc-node")) {
        setPanning(false);
        return;
      } else {
        setPanning(true);
        setCursor("grabbing");
      }
      let lastX = 0;
      let lastY = 0;
      if (transform !== "") {
        const matrix = transform.split(",");
        if (transform.indexOf("3d") === -1) {
          lastX = parseInt(matrix[4]);
          lastY = parseInt(matrix[5]);
        } else {
          lastX = parseInt(matrix[12]);
          lastY = parseInt(matrix[13]);
        }
      }
      if (!e.targetTouches) {
        // pan on desktop
        setStartX(e.pageX - lastX);
        setStartY(e.pageY - lastY);
      } else if (e.targetTouches.length === 1) {
        // pan on mobile device
        setStartX(e.targetTouches[0].pageX - lastX);
        setStartY(e.targetTouches[0].pageY - lastY);
      } else if (e.targetTouches.length > 1) {
        return;
      }
    };

    const updateChartScale = (newScale: number) => {
      if (!chart.current || !container.current) return;

      const chartElement = chart.current;
      const containerElement = container.current;

      const chartRectBefore = chartElement.getBoundingClientRect();
      const containerRect = containerElement.getBoundingClientRect();

      const viewportCenterX = containerRect.left + containerRect.width / 2;

      const viewportCenterY = containerRect.top + containerRect.height / 2;

      const chartCenterX = chartRectBefore.left + chartRectBefore.width / 2;

      const chartCenterY = chartRectBefore.top + chartRectBefore.height / 2;

      const anchorOffsetX = viewportCenterX - chartCenterX;
      const anchorOffsetY = viewportCenterY - chartCenterY;

      if (!transform) {
        setTransform(`matrix(${newScale}, 0, 0, ${newScale}, 0, 0)`);

        requestAnimationFrame(() => {
          if (!chart.current || !container.current) return;

          const chartRectAfter = chart.current.getBoundingClientRect();

          const newChartCenterX = chartRectAfter.left + chartRectAfter.width / 2;

          const newChartCenterY = chartRectAfter.top + chartRectAfter.height / 2;

          const newAnchorX = newChartCenterX + anchorOffsetX * newScale;

          const newAnchorY = newChartCenterY + anchorOffsetY * newScale;

          container.current.scrollLeft += newAnchorX - viewportCenterX;

          container.current.scrollTop += newAnchorY - viewportCenterY;
        });

        return;
      }

      const matrixMatch = transform.match(/matrix(3d)?\(([^)]+)\)/);

      if (!matrixMatch) return;

      const is3d = matrixMatch[1] === "3d";
      const matrix = matrixMatch[2].split(",").map(Number);
      

      const currentScale = Math.abs(matrix[0]);

      const updatedScale = currentScale * newScale;

     if (updatedScale < minZoom || updatedScale > maxZoom) {
  return;
}
      if (is3d) {
        matrix[0] = updatedScale;
        matrix[5] = updatedScale;
      } else {
        matrix[0] = updatedScale;
        matrix[3] = updatedScale;
      }

      setTransform(`matrix${is3d ? "3d" : ""}(${matrix.join(",")})`);

      requestAnimationFrame(() => {
        if (!chart.current || !container.current) return;

        const chartRectAfter = chart.current.getBoundingClientRect();

        const newChartCenterX = chartRectAfter.left + chartRectAfter.width / 2;

        const newChartCenterY = chartRectAfter.top + chartRectAfter.height / 2;

        const actualScaleRatio = updatedScale / currentScale;

        const newAnchorX = newChartCenterX + anchorOffsetX * actualScaleRatio;

        const newAnchorY = newChartCenterY + anchorOffsetY * actualScaleRatio;

        container.current.scrollLeft += newAnchorX - viewportCenterX;

        container.current.scrollTop += newAnchorY - viewportCenterY;
      });
    };

    const zoomHandler = (e: { deltaY: number }) => {
      const newScale = 1 + (e.deltaY > 0 ? -0.1 : 0.05);
      updateChartScale(newScale);
    };

    return (
      <div
        id="org-container"
        ref={container}
        className={"orgchart-container " + containerClass}
        onWheel={zoom ? zoomHandler : undefined}
        onMouseUp={pan && panning ? panEndHandler : undefined}
      >
        <div>
          <div
            ref={chart}
            className={"orgchart " + chartClass}
            style={{ transform: transform, cursor: cursor }}
            onClick={clickChartHandler}
            onMouseDown={pan ? panStartHandler : undefined}
            onMouseMove={pan && panning ? panHandler : undefined}
          >
            {datasource.map((ds) => (
              <div className="chart-cell" key={ds.key}>
                <ul>
                  <OrganisationChartNode
                    datasource={attachRel(ds.value, "00")}
                    NodeTemplate={NodeTemplate}
                    draggable={draggable && isEditMode}
                    collapsible={collapsible}
                    multipleSelect={multipleSelect && isEditMode}
                    changeHierarchy={changeHierarchy}
                    cloneNode={cloneNode}
                    onClickNode={onClickNode}
                    addNode={onClickAdd}
                    isEditMode={isEditMode}
                    openSideBar={openSideBar}
                    nextId={nextId}
                    dsKey={ds.key}
                    addNodeToRefs={addNodeToRefs}
                    hasCloneParent={false}
                  />
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
);

OrganisationChart.defaultProps = defaultProps;

export default OrganisationChart;
